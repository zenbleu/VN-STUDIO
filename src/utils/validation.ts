import type { ValidationIssue, VNProject } from '../types/project';

export interface ProjectProgress {
  overallPercent: number;
  completedScenes: number;
  totalScenes: number;
  totalBlocks: number;
  totalWords: number;
  charactersCount: number;
  confirmedCount: number;
  proposedCount: number;
  unresolvedCount: number;
  endingsCount: number;
}

export function calculateProjectProgress(project: VNProject): ProjectProgress {
  let totalScenes = 0;
  let completedScenes = 0;
  let totalBlocks = 0;
  let totalWords = 0;
  let endingsCount = 0;

  for (const ch of project.chapters) {
    for (const sc of ch.scenes) {
      totalScenes++;
      if (sc.completed) completedScenes++;
      totalBlocks += sc.blocks.length;
      for (const blk of sc.blocks) {
        if (blk.type === 'ending') endingsCount++;
        if (blk.text) {
          totalWords += blk.text.trim().split(/\s+/).filter(Boolean).length;
        }
        if (blk.choicePrompt) {
          totalWords += blk.choicePrompt.trim().split(/\s+/).filter(Boolean).length;
        }
        for (const opt of blk.choices ?? []) {
          totalWords += opt.text.trim().split(/\s+/).filter(Boolean).length;
        }
      }
    }
  }

  let confirmedCount = 0;
  let proposedCount = 0;
  let unresolvedCount = 0;

  const countStatus = (status: 'confirmed' | 'proposed' | 'unresolved' | undefined) => {
    if (status === 'confirmed') confirmedCount++;
    else if (status === 'proposed') proposedCount++;
    else if (status === 'unresolved') unresolvedCount++;
  };

  for (const e of project.storyBible) countStatus(e.status);
  for (const c of project.characters.profiles) countStatus(c.status);
  for (const w of project.worldbuilding) countStatus(w.status);
  for (const t of project.timeline) countStatus(t.status);
  for (const u of project.foundation.unresolvedIdeas) countStatus(u.status);

  // Weighted completion across foundation, chars, architecture, scenes
  const premiseFields = Object.values(project.foundation.premise).filter((v) => v.trim().length > 0).length;
  const foundationScore = (premiseFields / 6) * 25;
  const charScore = Math.min(1, project.characters.profiles.length / 2) * 20;
  const archScore = Math.min(1, project.architecture.nodes.length / 3) * 15;
  const sceneScore = totalScenes > 0 ? (completedScenes / totalScenes) * 40 : 0;

  return {
    overallPercent: Math.round(foundationScore + charScore + archScore + sceneScore),
    completedScenes,
    totalScenes,
    totalBlocks,
    totalWords,
    charactersCount: project.characters.profiles.length,
    confirmedCount,
    proposedCount,
    unresolvedCount,
    endingsCount,
  };
}

export function getReachableNodeIds(project: VNProject): Set<string> {
  const { nodes, edges } = project.architecture;
  if (nodes.length === 0) return new Set();

  // Start from prologue nodes, or nodes with no incoming edges, or the very first node
  const incomingCount = new Map<string, number>();
  for (const n of nodes) incomingCount.set(n.id, 0);
  for (const e of edges) {
    if (incomingCount.has(e.toNodeId)) {
      incomingCount.set(e.toNodeId, (incomingCount.get(e.toNodeId) ?? 0) + 1);
    }
  }

  let roots = nodes.filter((n) => n.type === 'prologue');
  if (roots.length === 0) {
    roots = nodes.filter((n) => (incomingCount.get(n.id) ?? 0) === 0);
  }
  if (roots.length === 0) roots = [nodes[0]];

  const visited = new Set<string>();
  const queue = roots.map((r) => r.id);
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const edge of edges) {
      if (edge.fromNodeId === current && !visited.has(edge.toNodeId)) {
        queue.push(edge.toNodeId);
      }
    }
  }
  return visited;
}

export function getReachableSceneIds(project: VNProject): Set<string> {
  const allScenes = project.chapters.flatMap((c) => c.scenes);
  if (allScenes.length === 0) return new Set();

  const entry = allScenes.find((s) => s.isEntryScene) ?? allScenes[0];
  const validSceneIds = new Set(allScenes.map((s) => s.id));
  const visited = new Set<string>();
  const queue: string[] = [entry.id];

  while (queue.length > 0) {
    const scId = queue.shift()!;
    if (visited.has(scId)) continue;
    visited.add(scId);

    const sc = allScenes.find((s) => s.id === scId);
    if (!sc) continue;

    for (const blk of sc.blocks) {
      if ((blk.type === 'jump_scene' || blk.type === 'call_scene') && blk.targetSceneId && validSceneIds.has(blk.targetSceneId)) {
        if (!visited.has(blk.targetSceneId)) queue.push(blk.targetSceneId);
      }
      if (blk.type === 'choice') {
        for (const opt of blk.choices ?? []) {
          if (opt.destinationSceneId && validSceneIds.has(opt.destinationSceneId) && !visited.has(opt.destinationSceneId)) {
            queue.push(opt.destinationSceneId);
          }
        }
        if (blk.mergeSceneId && validSceneIds.has(blk.mergeSceneId) && !visited.has(blk.mergeSceneId)) {
          queue.push(blk.mergeSceneId);
        }
      }
      if (blk.type === 'conditional') {
        if (blk.thenSceneId && validSceneIds.has(blk.thenSceneId) && !visited.has(blk.thenSceneId)) {
          queue.push(blk.thenSceneId);
        }
        if (blk.elseSceneId && validSceneIds.has(blk.elseSceneId) && !visited.has(blk.elseSceneId)) {
          queue.push(blk.elseSceneId);
        }
      }
    }
  }
  return visited;
}

export function validateProject(project: VNProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const charIds = new Set(project.characters.profiles.map((c) => c.id));
  const assetMap = new Map(project.assets.map((a) => [a.id, a]));
  const varIds = new Set(project.variables.map((v) => v.id));
  const sceneIds = new Set<string>();
  const seenIds = new Map<string, string>();

  const registerId = (id: string, context: string) => {
    if (seenIds.has(id)) {
      issues.push({
        id: `dup_${id}_${context}`,
        rule: 'duplicate_id',
        severity: 'error',
        title: `Duplicate ID detected: ${id}`,
        detail: `${context} shares the same identifier as ${seenIds.get(id)}.`,
        targetModule: 'export',
      });
    } else {
      seenIds.set(id, context);
    }
  };

  for (const c of project.characters.profiles) registerId(c.id, `Character "${c.fullName}"`);
  for (const a of project.assets) registerId(a.id, `Asset "${a.name}"`);
  for (const v of project.variables) registerId(v.id, `Variable "${v.name}"`);
  for (const ch of project.chapters) {
    registerId(ch.id, `Chapter ${ch.number}`);
    for (const sc of ch.scenes) {
      registerId(sc.id, `Scene "${sc.title}"`);
      sceneIds.add(sc.id);
    }
  }

  // Validate script blocks
  for (const ch of project.chapters) {
    for (const sc of ch.scenes) {
      for (const blk of sc.blocks) {
        registerId(blk.id, `Block in ${sc.title}`);

        if (blk.characterId && !charIds.has(blk.characterId)) {
          issues.push({
            id: `miss_chr_${blk.id}`,
            rule: 'missing_character',
            severity: 'error',
            title: 'Missing character reference',
            detail: `A ${blk.type} block in "${sc.title}" references a character that no longer exists.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }

        if (blk.type === 'background' && (!blk.assetId || !assetMap.has(blk.assetId))) {
          issues.push({
            id: `miss_bg_${blk.id}`,
            rule: 'missing_background',
            severity: 'warning',
            title: 'Missing background asset',
            detail: `Background block in "${sc.title}" does not point to an existing background asset.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }

        if ((blk.type === 'show_sprite' || blk.type === 'cg' || blk.type === 'unlock_cg') && blk.assetId && !assetMap.has(blk.assetId)) {
          issues.push({
            id: `miss_spr_${blk.id}`,
            rule: 'missing_sprite',
            severity: 'warning',
            title: 'Missing sprite or CG reference',
            detail: `Visual block in "${sc.title}" points to a deleted asset.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }

        if ((blk.type === 'play_bgm' || blk.type === 'play_sfx' || blk.type === 'voice') && blk.assetId && !assetMap.has(blk.assetId)) {
          issues.push({
            id: `miss_aud_${blk.id}`,
            rule: 'missing_audio',
            severity: 'warning',
            title: 'Missing audio asset',
            detail: `Audio block in "${sc.title}" points to a missing asset.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }

        if (blk.type === 'choice') {
          const opts = blk.choices ?? [];
          if (opts.length === 0) {
            issues.push({
              id: `empty_choice_${blk.id}`,
              rule: 'choice_no_destination',
              severity: 'error',
              title: 'Choice block has no options',
              detail: `"${sc.title}" contains a Choice block without selectable options.`,
              targetModule: 'script',
              targetChapterId: ch.id,
              targetSceneId: sc.id,
              targetBlockId: blk.id,
            });
          }
          for (const opt of opts) {
            if (!opt.destinationSceneId || !sceneIds.has(opt.destinationSceneId)) {
              issues.push({
                id: `opt_dest_${opt.id}`,
                rule: 'choice_no_destination',
                severity: 'warning',
                title: `Choice option "${opt.text}" has no destination`,
                detail: `In "${sc.title}", this branch option does not point to an existing scene.`,
                targetModule: 'script',
                targetChapterId: ch.id,
                targetSceneId: sc.id,
                targetBlockId: blk.id,
              });
            }
            for (const mut of opt.variableChanges) {
              if (!varIds.has(mut.variableId)) {
                issues.push({
                  id: `opt_var_${opt.id}_${mut.variableId}`,
                  rule: 'uninitialized_variable',
                  severity: 'error',
                  title: 'Uninitialized variable in choice',
                  detail: `Option "${opt.text}" modifies a variable that does not exist in Variable Manager.`,
                  targetModule: 'variables',
                });
              }
            }
          }
        }

        if (blk.mutation && !varIds.has(blk.mutation.variableId)) {
          issues.push({
            id: `mut_var_${blk.id}`,
            rule: 'uninitialized_variable',
            severity: 'error',
            title: 'Uninitialized variable in Set Variable block',
            detail: `"${sc.title}" attempts to change a variable that is not defined.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }

        if (blk.condition && !varIds.has(blk.condition.variableId)) {
          issues.push({
            id: `cond_var_${blk.id}`,
            rule: 'uninitialized_variable',
            severity: 'error',
            title: 'Uninitialized variable in condition',
            detail: `"${sc.title}" checks a variable that does not exist.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: blk.id,
          });
        }
      }

      // Check branches without continuation (no jump/choice/ending and not entry-only empty draft)
      if (sc.blocks.length > 0) {
        const last = sc.blocks[sc.blocks.length - 1];
        const hasFlowOut = ['choice', 'jump_scene', 'call_scene', 'return', 'ending', 'chapter_complete'].includes(last.type);
        if (!hasFlowOut) {
          issues.push({
            id: `dead_end_${sc.id}`,
            rule: 'branch_dead_end',
            severity: 'info',
            title: `Scene "${sc.title}" has no outgoing continuation`,
            detail: `The last block is "${last.type}". Consider adding a Choice, Jump to Scene, or Ending block.`,
            targetModule: 'script',
            targetChapterId: ch.id,
            targetSceneId: sc.id,
            targetBlockId: last.id,
          });
        }
      }
    }
  }

  // Unreachable scenes
  const reachableScenes = getReachableSceneIds(project);
  for (const ch of project.chapters) {
    for (const sc of ch.scenes) {
      if (!reachableScenes.has(sc.id)) {
        issues.push({
          id: `unreach_sc_${sc.id}`,
          rule: 'unreachable_scene',
          severity: 'warning',
          title: `Unreachable scene: "${sc.title}"`,
          detail: `No Jump, Choice, or Merge block leads from the entry scene to Ch ${ch.number} · ${sc.title}.`,
          targetModule: 'script',
          targetChapterId: ch.id,
          targetSceneId: sc.id,
        });
      }
    }
  }

  // Unreachable story map nodes & missing ending conditions
  const reachableNodes = getReachableNodeIds(project);
  for (const nd of project.architecture.nodes) {
    if (!reachableNodes.has(nd.id)) {
      issues.push({
        id: `unreach_nd_${nd.id}`,
        rule: 'unreachable_node',
        severity: 'warning',
        title: `Disconnected story node: "${nd.label}"`,
        detail: 'Connect this node in Story Architecture so readers can reach its path.',
        targetModule: 'architecture',
        targetNodeId: nd.id,
      });
    }
    if (nd.type === 'ending' && !nd.endingCondition) {
      issues.push({
        id: `end_cond_${nd.id}`,
        rule: 'missing_ending_condition',
        severity: 'info',
        title: `Ending "${nd.label}" has no condition attached`,
        detail: 'Optional: attach a variable condition so route branching can be validated.',
        targetModule: 'architecture',
        targetNodeId: nd.id,
      });
    }
  }

  // Continuity check: Story Bible facts flagged unknown by a character who appears speaking about keywords
  for (const entry of project.storyBible) {
    if (entry.category === 'Secrets and mysteries' && entry.unknownByCharacterIds.length > 0 && entry.status === 'confirmed') {
      const keywords = entry.title
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 6);
      if (keywords.length > 0) {
        for (const ch of project.chapters) {
          for (const sc of ch.scenes) {
            for (const blk of sc.blocks) {
              if (
                blk.type === 'dialogue' &&
                blk.characterId &&
                entry.unknownByCharacterIds.includes(blk.characterId) &&
                blk.text
              ) {
                const lower = blk.text.toLowerCase();
                if (keywords.some((kw) => lower.includes(kw))) {
                  const charName = project.characters.profiles.find((c) => c.id === blk.characterId)?.fullName ?? 'Character';
                  issues.push({
                    id: `cont_${entry.id}_${blk.id}`,
                    rule: 'continuity_knowledge',
                    severity: 'info',
                    title: `Continuity check: ${charName} references "${entry.title}"`,
                    detail: `${entry.code} lists ${charName} as unaware of this fact. Verify this dialogue in "${sc.title}" does not spoil it prematurely.`,
                    targetModule: 'script',
                    targetChapterId: ch.id,
                    targetSceneId: sc.id,
                    targetBlockId: blk.id,
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  return issues;
}

export function getCharacterAppearances(
  project: VNProject,
  characterId: string,
): Array<{ chapterId: string; chapterNumber: number; chapterTitle: string; sceneId: string; sceneTitle: string; lines: number }> {
  const results = [];
  for (const ch of project.chapters) {
    for (const sc of ch.scenes) {
      const lines = sc.blocks.filter(
        (b) => b.characterId === characterId || b.relationshipTargetId === characterId,
      ).length;
      if (lines > 0) {
        results.push({
          chapterId: ch.id,
          chapterNumber: ch.number,
          chapterTitle: ch.title,
          sceneId: sc.id,
          sceneTitle: sc.title,
          lines,
        });
      }
    }
  }
  return results;
}

export function getVariableUsage(
  project: VNProject,
  variableId: string,
): Array<{ chapterNumber: number; sceneTitle: string; blockType: string; role: 'reads' | 'writes' }> {
  const usage: Array<{ chapterNumber: number; sceneTitle: string; blockType: string; role: 'reads' | 'writes' }> = [];
  for (const ch of project.chapters) {
    for (const sc of ch.scenes) {
      for (const blk of sc.blocks) {
        if (blk.mutation?.variableId === variableId) {
          usage.push({ chapterNumber: ch.number, sceneTitle: sc.title, blockType: blk.type, role: 'writes' });
        }
        if (blk.condition?.variableId === variableId || blk.attachedCondition?.variableId === variableId) {
          usage.push({ chapterNumber: ch.number, sceneTitle: sc.title, blockType: blk.type, role: 'reads' });
        }
        if (blk.type === 'choice') {
          for (const opt of blk.choices ?? []) {
            if (opt.condition?.variableId === variableId) {
              usage.push({ chapterNumber: ch.number, sceneTitle: sc.title, blockType: 'choice condition', role: 'reads' });
            }
            if (opt.variableChanges.some((vc) => vc.variableId === variableId)) {
              usage.push({ chapterNumber: ch.number, sceneTitle: sc.title, blockType: 'choice effect', role: 'writes' });
            }
          }
        }
      }
    }
  }
  return usage;
}
