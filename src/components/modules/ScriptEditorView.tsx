import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  GripVertical,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ScriptBlock,
  ScriptBlockType,
  ScriptChapter,
  ScriptScene,
  VNProject,
} from '../../types/project';
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  createDefaultBlock,
  getBlockDefinition,
  summarizeBlock,
  type BlockCategory,
} from '../../utils/blockCatalog';
import { createId } from '../../utils/id';
import {
  EmptyState,
  LineTabs,
  Modal,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  StatusText,
  TextInput,
} from '../ui/Primitives';
import { ScriptBlockInspector } from './ScriptBlockInspector';
import { VNPlayerModal } from './VNPlayerModal';

export function ScriptEditorView({
  project,
  selectedChapterId,
  selectedSceneId,
  selectedBlockId,
  onSelectChapter,
  onSelectScene,
  onSelectBlock,
  onChange,
}: {
  project: VNProject;
  selectedChapterId: string | null;
  selectedSceneId: string | null;
  selectedBlockId: string | null;
  onSelectChapter: (id: string) => void;
  onSelectScene: (id: string) => void;
  onSelectBlock: (id: string | null) => void;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [viewMode, setViewMode] = useState<'blocks' | 'preview'>('blocks');
  const [addBlockOpen, setAddBlockOpen] = useState(false);
  const [blockCatTab, setBlockCatTab] = useState<BlockCategory>('Text & Dialogue');
  const [playerOpen, setPlayerOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const activeChapter =
    project.chapters.find((c) => c.id === selectedChapterId) ?? project.chapters[0] ?? null;
  const activeScene =
    activeChapter?.scenes.find((s) => s.id === selectedSceneId) ??
    activeChapter?.scenes[0] ??
    null;

  const activeBlockIndex = activeScene
    ? activeScene.blocks.findIndex((b) => b.id === selectedBlockId)
    : -1;
  const activeBlock =
    activeBlockIndex >= 0 && activeScene ? activeScene.blocks[activeBlockIndex] : null;

  const filteredCatalog = useMemo(
    () => BLOCK_CATALOG.filter((d) => d.category === blockCatTab),
    [blockCatTab],
  );

  const updateScene = (chapterId: string, sceneId: string, updater: (sc: ScriptScene) => ScriptScene) => {
    onChange((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) =>
        ch.id !== chapterId
          ? ch
          : {
              ...ch,
              scenes: ch.scenes.map((sc) => (sc.id === sceneId ? updater(sc) : sc)),
            },
      ),
    }));
  };

  const addChapter = () => {
    const nextNum = project.chapters.length + 1;
    const scId = createId('sc');
    const newCh: ScriptChapter = {
      id: createId('ch'),
      number: nextNum,
      title: `Chapter ${nextNum}`,
      summary: '',
      status: 'proposed',
      scenes: [
        {
          id: scId,
          title: 'Opening Scene',
          summary: '',
          status: 'proposed',
          completed: false,
          notes: '',
          blocks: [],
        },
      ],
    };
    onChange((prev) => ({ ...prev, chapters: [...prev.chapters, newCh] }));
    onSelectChapter(newCh.id);
    onSelectScene(scId);
    onSelectBlock(null);
  };

  const addScene = (chapterId: string) => {
    const ch = project.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    const newSc: ScriptScene = {
      id: createId('sc'),
      title: `Scene ${ch.scenes.length + 1}`,
      summary: '',
      status: 'proposed',
      completed: false,
      notes: '',
      blocks: [],
    };
    onChange((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) =>
        c.id === chapterId ? { ...c, scenes: [...c.scenes, newSc] } : c,
      ),
    }));
    onSelectChapter(chapterId);
    onSelectScene(newSc.id);
    onSelectBlock(null);
  };

  const insertBlock = (type: ScriptBlockType) => {
    if (!activeChapter || !activeScene) return;
    const newBlk = createDefaultBlock(type, project);
    updateScene(activeChapter.id, activeScene.id, (sc) => {
      const insertAt = activeBlockIndex >= 0 ? activeBlockIndex + 1 : sc.blocks.length;
      const copy = [...sc.blocks];
      copy.splice(insertAt, 0, newBlk);
      return { ...sc, blocks: copy };
    });
    onSelectBlock(newBlk.id);
    setAddBlockOpen(false);
  };

  const updateBlock = (blockId: string, patch: Partial<ScriptBlock>) => {
    if (!activeChapter || !activeScene) return;
    updateScene(activeChapter.id, activeScene.id, (sc) => ({
      ...sc,
      blocks: sc.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const duplicateBlock = (blockId: string) => {
    if (!activeChapter || !activeScene) return;
    const idx = activeScene.blocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    const orig = activeScene.blocks[idx];
    const cloned: ScriptBlock = {
      ...JSON.parse(JSON.stringify(orig)),
      id: createId('blk'),
    };
    updateScene(activeChapter.id, activeScene.id, (sc) => {
      const copy = [...sc.blocks];
      copy.splice(idx + 1, 0, cloned);
      return { ...sc, blocks: copy };
    });
    onSelectBlock(cloned.id);
  };

  const deleteBlock = (blockId: string) => {
    if (!activeChapter || !activeScene) return;
    updateScene(activeChapter.id, activeScene.id, (sc) => ({
      ...sc,
      blocks: sc.blocks.filter((b) => b.id !== blockId),
    }));
    if (selectedBlockId === blockId) onSelectBlock(null);
  };

  const moveBlock = (fromIdx: number, toIdx: number) => {
    if (!activeChapter || !activeScene) return;
    if (toIdx < 0 || toIdx >= activeScene.blocks.length || fromIdx === toIdx) return;
    updateScene(activeChapter.id, activeScene.id, (sc) => {
      const copy = [...sc.blocks];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return { ...sc, blocks: copy };
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <ModuleHeader
        title="Script Editor"
        subtitle="Hybrid block-based visual novel builder with drag-to-reorder blocks, continuous reading preview, and an interactive route simulator."
        actions={
          <>
            <SecondaryButton type="button" onClick={() => setPlayerOpen(true)}>
              <Play className="h-3.5 w-3.5" />
              <span>Play Scene</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              disabled={!activeScene}
              onClick={() => setAddBlockOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Block</span>
            </PrimaryButton>
          </>
        }
      />

      {/* 3-zone Script Workspace: Chapter/Scene tree | Center blocks/preview | Right Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[235px_1fr_330px]">
        {/* Chapter / Scene Hierarchy */}
        <aside className="flex flex-col gap-3 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-3">
          <div className="flex items-center justify-between border-b border-[#f2b6c6]/10 px-1 pb-2">
            <span className="text-xs font-medium text-[#c9bec3]">Chapters &amp; Scenes</span>
            <button
              type="button"
              onClick={addChapter}
              className="cursor-pointer text-[11px] font-medium text-[#f2b6c6] hover:underline"
            >
              + Chapter
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {project.chapters.map((ch) => (
              <div key={ch.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1 px-1">
                  <span className="truncate font-display text-xs font-semibold text-[#f5eff1]">
                    Ch {ch.number}: {ch.title}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add scene to Chapter ${ch.number}`}
                    onClick={() => addScene(ch.id)}
                    className="shrink-0 cursor-pointer text-[11px] text-[#8a7f85] hover:text-[#f2b6c6]"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-col gap-0.5 pl-1">
                  {ch.scenes.map((sc) => {
                    const isActive = activeScene?.id === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          onSelectChapter(ch.id);
                          onSelectScene(sc.id);
                          onSelectBlock(sc.blocks[0]?.id ?? null);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isActive
                            ? 'nav-line-active text-[#fdeef2]'
                            : 'text-[#a89da2] hover:bg-[#f2b6c6]/5 hover:text-[#f5eff1]'
                        }`}
                      >
                        <span className="truncate">{sc.title}</span>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8a7f85]">
                          {sc.blocks.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center Editor / Continuous Preview */}
        <section className="flex flex-col gap-4 rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
          {!activeChapter || !activeScene ? (
            <EmptyState
              title="No scene selected"
              description="Add a chapter and scene from the hierarchy panel to begin building script blocks."
              action={
                <PrimaryButton type="button" onClick={addChapter}>
                  Create Chapter 1
                </PrimaryButton>
              }
            />
          ) : (
            <>
              {/* Scene Meta & View Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f2b6c6]/12 pb-3">
                <div className="flex min-w-[200px] flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#8a7f85]">
                    <span>Chapter {activeChapter.number}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={activeScene.status} />
                  </div>
                  <TextInput
                    aria-label="Scene title"
                    value={activeScene.title}
                    onChange={(e) =>
                      updateScene(activeChapter.id, activeScene.id, (sc) => ({
                        ...sc,
                        title: e.target.value,
                      }))
                    }
                    className="border-transparent bg-transparent px-0 py-0.5 font-display text-lg font-semibold focus:border-[#f2b6c6]/30 focus:bg-[#141115] focus:px-2"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#b8adb2]">
                  <CheckCircle2
                    className={`h-4 w-4 ${activeScene.completed ? 'text-[#9fd4b6]' : 'text-[#6f656b]'}`}
                  />
                  <input
                    type="checkbox"
                    checked={activeScene.completed}
                    onChange={(e) =>
                      updateScene(activeChapter.id, activeScene.id, (sc) => ({
                        ...sc,
                        completed: e.target.checked,
                      }))
                    }
                    className="sr-only"
                  />
                  <span>{activeScene.completed ? 'Complete' : 'Mark complete'}</span>
                </label>
              </div>

              {/* Hybrid Toggle + Quick Insert Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <LineTabs
                  tabs={[
                    { id: 'blocks', label: 'Block Builder', count: activeScene.blocks.length },
                    { id: 'preview', label: 'Continuous Preview' },
                  ]}
                  active={viewMode}
                  onChange={setViewMode}
                />
                {viewMode === 'blocks' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['dialogue', 'narration', 'choice', 'background'] as ScriptBlockType[]).map(
                      (quickType) => (
                        <button
                          key={quickType}
                          type="button"
                          onClick={() => insertBlock(quickType)}
                          className="cursor-pointer rounded border border-[#f2b6c6]/16 bg-[#141115] px-2.5 py-1 text-[11px] font-medium text-[#d9ced3] transition-colors hover:border-[#f2b6c6]/50 hover:text-[#f8cfd9]"
                        >
                          + {getBlockDefinition(quickType).label}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>

              {/* Blocks List */}
              {viewMode === 'blocks' ? (
                activeScene.blocks.length === 0 ? (
                  <EmptyState
                    title="Empty scene"
                    description="Start assembling this scene visually with Dialogue, Narration, Visual cues, Choices, or Special Event blocks."
                    action={
                      <PrimaryButton type="button" onClick={() => setAddBlockOpen(true)}>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add First Block</span>
                      </PrimaryButton>
                    }
                  />
                ) : (
                  <div className="flex flex-col gap-2">
                    {activeScene.blocks.map((blk, idx) => {
                      const def = getBlockDefinition(blk.type);
                      const isSelected = blk.id === selectedBlockId;
                      const char = project.characters.profiles.find((c) => c.id === blk.characterId);
                      const summary = summarizeBlock(blk, project);
                      const isDropTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;

                      return (
                        <div
                          key={blk.id}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverIndex !== idx) setDragOverIndex(idx);
                          }}
                          onDragLeave={() => {
                            if (dragOverIndex === idx) setDragOverIndex(null);
                          }}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== idx) {
                              moveBlock(dragIndex, idx);
                            }
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onDragEnd={() => {
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onClick={() => onSelectBlock(blk.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectBlock(blk.id);
                            }
                          }}
                          className={`group flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-3 transition-colors duration-150 ${
                            isDropTarget
                              ? 'border-[#f2b6c6] bg-[#f2b6c6]/14'
                              : isSelected
                                ? 'border-[#f2b6c6]/55 bg-[#231b22]'
                                : 'border-[#f2b6c6]/12 bg-[#141115] hover:border-[#f2b6c6]/30'
                          }`}
                        >
                          <span
                            className="mt-0.5 cursor-grab text-[#6f656b] hover:text-[#f2b6c6]"
                            title="Drag to reorder"
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-mono tabular-nums text-[#7e7379]">
                                #{String(idx + 1).padStart(3, '0')}
                              </span>
                              <span style={{ color: def.accentHex }} className="font-medium">
                                {def.label}
                              </span>
                              {char && (blk.type === 'dialogue' || blk.type === 'monologue') && (
                                <>
                                  <span aria-hidden="true" className="text-[#6f656b]">·</span>
                                  <span className="font-medium text-[#f5eff1]">{char.fullName}</span>
                                </>
                              )}
                              {blk.expression && blk.type === 'dialogue' && (
                                <>
                                  <span aria-hidden="true" className="text-[#6f656b]">·</span>
                                  <span className="text-[#8a7f85]">{blk.expression}</span>
                                </>
                              )}
                            </div>

                            <p
                              className={`mt-1 line-clamp-2 text-sm leading-relaxed text-[#dfd5da] ${
                                blk.type === 'monologue' ? 'italic' : ''
                              }`}
                            >
                              {summary}
                            </p>

                            {blk.type === 'choice' && (blk.choices?.length ?? 0) > 0 && (
                              <div className="mt-2 flex flex-col gap-1 border-t border-[#f2b6c6]/10 pt-2">
                                {blk.choices!.map((opt, optIdx) => {
                                  const destSc = project.chapters
                                    .flatMap((c) => c.scenes.map((s) => ({ ...s, chNum: c.number })))
                                    .find((s) => s.id === opt.destinationSceneId);
                                  return (
                                    <div
                                      key={opt.id}
                                      className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#a89da2]"
                                    >
                                      <span>
                                        {String.fromCharCode(65 + optIdx)}: {opt.text}
                                      </span>
                                      <span className="font-mono text-[#8a7f85]">
                                        → {destSc ? `Ch ${destSc.chNum} · ${destSc.title}` : 'Unassigned'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div
                            className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={idx === 0}
                              aria-label="Move block up"
                              onClick={() => moveBlock(idx, idx - 1)}
                              className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1] disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeScene.blocks.length - 1}
                              aria-label="Move block down"
                              onClick={() => moveBlock(idx, idx + 1)}
                              className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1] disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Duplicate block"
                              onClick={() => duplicateBlock(blk.id)}
                              className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete block"
                              onClick={() => deleteBlock(blk.id)}
                              className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* Continuous Reading Preview */
                <div className="flex flex-col gap-4 rounded-md border border-[#f2b6c6]/12 bg-[#141115] p-6">
                  <div className="border-b border-[#f2b6c6]/12 pb-3">
                    <p className="font-mono text-[11px] text-[#f2b6c6]">
                      Chapter {activeChapter.number} — {activeChapter.title}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#f5eff1]">
                      {activeScene.title}
                    </h3>
                  </div>

                  {activeScene.blocks.length === 0 ? (
                    <p className="text-sm text-[#8a7f85]">No blocks in this scene yet.</p>
                  ) : (
                    <div className="flex max-w-2xl flex-col gap-4 text-[15px] leading-relaxed">
                      {activeScene.blocks.map((blk) => {
                        const char = project.characters.profiles.find(
                          (c) => c.id === blk.characterId,
                        );
                        if (blk.type === 'dialogue') {
                          return (
                            <div key={blk.id}>
                              <span
                                className="font-display text-xs font-semibold tracking-wide"
                                style={{ color: char?.accentColor ?? '#f2b6c6' }}
                              >
                                {char?.fullName ?? 'Character'}
                                {blk.expression ? ` (${blk.expression})` : ''}
                              </span>
                              <p className="mt-0.5 text-[#f5eff1]">“{blk.text}”</p>
                            </div>
                          );
                        }
                        if (blk.type === 'narration') {
                          return (
                            <p key={blk.id} className="text-[#c9bec3]">
                              {blk.text}
                            </p>
                          );
                        }
                        if (blk.type === 'monologue') {
                          return (
                            <p key={blk.id} className="italic text-[#e4ced7]">
                              {char ? `${char.nickname || char.fullName}: ` : ''}
                              {blk.text}
                            </p>
                          );
                        }
                        if (blk.type === 'system_message') {
                          return (
                            <div
                              key={blk.id}
                              className="rounded border border-[#b4c9d8]/25 bg-[#1b2026] px-3.5 py-2 text-xs text-[#c7d9e5]"
                            >
                              {blk.text}
                            </div>
                          );
                        }
                        if (blk.type === 'choice') {
                          return (
                            <div
                              key={blk.id}
                              className="rounded border border-[#e6c88a]/25 bg-[#1d1914] p-3.5 text-xs"
                            >
                              <p className="font-medium text-[#e6c88a]">
                                Choice: {blk.choicePrompt}
                              </p>
                              <ul className="mt-1.5 flex flex-col gap-1 text-[#d9ced3]">
                                {(blk.choices ?? []).map((opt, i) => (
                                  <li key={opt.id}>
                                    {String.fromCharCode(65 + i)}. {opt.text}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        }
                        return (
                          <p
                            key={blk.id}
                            className="font-mono text-[11px] text-[#8a7f85]"
                          >
                            [{getBlockDefinition(blk.type).label}: {summarizeBlock(blk, project)}]
                          </p>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {/* Right Properties / Block Inspector */}
        <aside className="self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
          {!activeBlock ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#f5eff1]">No block selected</p>
              <p className="mt-1 text-xs leading-relaxed text-[#8a7f85]">
                Click any script block to edit dialogue, expressions, branching options, conditions, and notes.
              </p>
            </div>
          ) : (
            <ScriptBlockInspector
              block={activeBlock}
              blockIndex={activeBlockIndex}
              project={project}
              onUpdate={(patch) => updateBlock(activeBlock.id, patch)}
              onDuplicate={() => duplicateBlock(activeBlock.id)}
              onDelete={() => deleteBlock(activeBlock.id)}
            />
          )}
        </aside>
      </div>

      {/* Add Block Library Modal */}
      <Modal
        open={addBlockOpen}
        onClose={() => setAddBlockOpen(false)}
        title="Add Script Block"
        subtitle="Select a visual action block—no scripting syntax required."
        maxWidthClass="max-w-2xl"
      >
        <div className="flex flex-col gap-4">
          <LineTabs
            tabs={BLOCK_CATEGORIES.map((cat) => ({
              id: cat,
              label: cat,
              count: BLOCK_CATALOG.filter((d) => d.category === cat).length,
            }))}
            active={blockCatTab}
            onChange={setBlockCatTab}
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredCatalog.map((def) => (
              <button
                key={def.type}
                type="button"
                onClick={() => insertBlock(def.type)}
                className="flex cursor-pointer flex-col rounded-md border border-[#f2b6c6]/14 bg-[#141115] p-3 text-left transition-colors hover:border-[#f2b6c6]/50 hover:bg-[#221a21]"
              >
                <span className="font-display text-sm font-medium" style={{ color: def.accentHex }}>
                  {def.label}
                </span>
                <span className="mt-0.5 text-xs text-[#9f9398]">{def.shortDesc}</span>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Live VN Player / Simulator */}
      <VNPlayerModal
        open={playerOpen}
        onClose={() => setPlayerOpen(false)}
        project={project}
        initialSceneId={activeScene?.id}
      />
    </div>
  );
}
