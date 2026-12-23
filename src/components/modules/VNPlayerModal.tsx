import React, { useMemo, useState } from 'react';
import { ChevronRight, RotateCcw, Sliders } from 'lucide-react';
import type { ChoiceOption, VNProject } from '../../types/project';
import {
  applyVariableMutation,
  createInitialVariableState,
  evaluateCondition,
  type VariableStateMap,
} from '../../utils/conditionEval';
import { Modal, PrimaryButton, SecondaryButton } from '../ui/Primitives';

export function VNPlayerModal({
  open,
  onClose,
  project,
  initialSceneId,
}: {
  open: boolean;
  onClose: () => void;
  project: VNProject;
  initialSceneId?: string;
}) {
  const allScenes = useMemo(
    () => project.chapters.flatMap((c) => c.scenes.map((s) => ({ ...s, chapterNumber: c.number, chapterTitle: c.title }))),
    [project.chapters],
  );
  const startSceneId = initialSceneId ?? allScenes.find((s) => s.isEntryScene)?.id ?? allScenes[0]?.id;

  const [sceneId, setSceneId] = useState<string | undefined>(startSceneId);
  const [blockIndex, setBlockIndex] = useState(0);
  const [vars, setVars] = useState<VariableStateMap>(() => createInitialVariableState(project.variables));
  const [activeBgId, setActiveBgId] = useState<string | undefined>(undefined);
  const [visibleSprites, setVisibleSprites] = useState<Record<string, { expression?: string; position?: string; assetId?: string }>>({});
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [showVars, setShowVars] = useState(true);
  const [endingReached, setEndingReached] = useState<{ title: string; type: string; text: string } | null>(null);
  const [callStack, setCallStack] = useState<Array<{ sceneId: string; nextIndex: number }>>([]);

  const initializeFromScene = React.useCallback(
    (targetId: string | undefined) => {
      const targetScene = allScenes.find((s) => s.id === targetId);
      const sceneBlocks = targetScene?.blocks ?? [];
      let initialBg: string | undefined;
      const initialSprites: Record<string, { expression?: string; position?: string; assetId?: string }> = {};
      let firstPlayableIdx = 0;

      while (firstPlayableIdx < sceneBlocks.length) {
        const blk = sceneBlocks[firstPlayableIdx];
        if (blk.type === 'background') {
          if (blk.assetId) initialBg = blk.assetId;
          firstPlayableIdx++;
        } else if (blk.type === 'play_bgm' || blk.type === 'play_sfx' || blk.type === 'stop_bgm') {
          firstPlayableIdx++;
        } else if (blk.type === 'show_sprite' && blk.characterId) {
          initialSprites[blk.characterId] = {
            expression: blk.expression,
            position: blk.position ?? 'center',
            assetId: blk.assetId,
          };
          firstPlayableIdx++;
        } else {
          break;
        }
      }

      setSceneId(targetId);
      setBlockIndex(Math.min(firstPlayableIdx, Math.max(0, sceneBlocks.length - 1)));
      setVars(createInitialVariableState(project.variables));
      setActiveBgId(initialBg);
      setVisibleSprites(initialSprites);
      setActiveNote(null);
      setHistory([]);
      setEndingReached(null);
      setCallStack([]);
    },
    [allScenes, project.variables],
  );

  const wasOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (open && !wasOpenRef.current) {
      initializeFromScene(startSceneId);
    }
    wasOpenRef.current = open;
  }, [open, startSceneId, initializeFromScene]);

  const currentScene = allScenes.find((s) => s.id === sceneId);
  const blocks = currentScene?.blocks ?? [];
  const currentBlock = blocks[blockIndex];

  const bgAsset = project.assets.find((a) => a.id === activeBgId);

  const resetRun = () => initializeFromScene(startSceneId);

  const advance = () => {
    if (!currentScene || !currentBlock) return;
    if (endingReached) return;

    // Apply side effects before advancing if block is non-interactive
    let nextIdx = blockIndex + 1;
    let nextScene = currentScene.id;
    let nextVars = vars;

    if (currentBlock.type === 'background' && currentBlock.assetId) {
      setActiveBgId(currentBlock.assetId);
    } else if (currentBlock.type === 'show_sprite' && currentBlock.characterId) {
      setVisibleSprites((prev) => ({
        ...prev,
        [currentBlock.characterId!]: {
          expression: currentBlock.expression,
          position: currentBlock.position ?? 'center',
          assetId: currentBlock.assetId,
        },
      }));
    } else if (currentBlock.type === 'sprite_expression' && currentBlock.characterId) {
      setVisibleSprites((prev) => ({
        ...prev,
        [currentBlock.characterId!]: {
          ...prev[currentBlock.characterId!],
          expression: currentBlock.expression,
        },
      }));
    } else if (currentBlock.type === 'hide_sprite' && currentBlock.characterId) {
      setVisibleSprites((prev) => {
        const copy = { ...prev };
        delete copy[currentBlock.characterId!];
        return copy;
      });
    } else if (currentBlock.type === 'set_variable' && currentBlock.mutation) {
      nextVars = applyVariableMutation(currentBlock.mutation, vars, project.variables);
      setVars(nextVars);
    } else if (currentBlock.type === 'jump_scene' && currentBlock.targetSceneId) {
      setSceneId(currentBlock.targetSceneId);
      setBlockIndex(0);
      setHistory((h) => [...h, `Jumped to ${allScenes.find((s) => s.id === currentBlock.targetSceneId)?.title ?? 'scene'}`]);
      return;
    } else if (currentBlock.type === 'call_scene' && currentBlock.targetSceneId) {
      setCallStack((st) => [...st, { sceneId: currentScene.id, nextIndex: blockIndex + 1 }]);
      setSceneId(currentBlock.targetSceneId);
      setBlockIndex(0);
      return;
    } else if (currentBlock.type === 'return') {
      const top = callStack[callStack.length - 1];
      if (top) {
        setCallStack((st) => st.slice(0, -1));
        setSceneId(top.sceneId);
        setBlockIndex(top.nextIndex);
        return;
      }
    } else if (currentBlock.type === 'conditional') {
      const pass = evaluateCondition(currentBlock.condition, vars, project.variables);
      const jumpTo = pass ? currentBlock.thenSceneId : currentBlock.elseSceneId;
      if (jumpTo) {
        setSceneId(jumpTo);
        setBlockIndex(0);
        setHistory((h) => [...h, `Condition evaluated ${pass ? 'TRUE' : 'FALSE'} → jumped`]);
        return;
      }
      setActiveNote(pass ? currentBlock.thenText || 'Condition TRUE' : currentBlock.elseText || 'Condition FALSE');
    } else if (currentBlock.type === 'ending') {
      setEndingReached({
        title: currentBlock.endingTitle || 'Ending',
        type: currentBlock.endingType || 'neutral',
        text: currentBlock.text || 'End of playable route.',
      });
      return;
    }

    if (nextIdx >= blocks.length) {
      setEndingReached({
        title: 'End of Scene',
        type: 'preview',
        text: `Reached the last block of "${currentScene.title}".`,
      });
      return;
    }

    // Skip over blocks whose optional attachedCondition evaluates false
    while (nextIdx < blocks.length) {
      const candidate = blocks[nextIdx];
      if (
        candidate.attachedCondition &&
        !evaluateCondition(candidate.attachedCondition, nextVars, project.variables)
      ) {
        nextIdx++;
        continue;
      }
      break;
    }

    if (nextIdx >= blocks.length) {
      setEndingReached({
        title: 'End of Scene',
        type: 'preview',
        text: `Reached the last block of "${currentScene.title}".`,
      });
      return;
    }

    setActiveNote(null);
    setSceneId(nextScene);
    setBlockIndex(nextIdx);
  };

  const selectChoice = (opt: ChoiceOption) => {
    let updated = vars;
    for (const mut of opt.variableChanges) {
      updated = applyVariableMutation(mut, updated, project.variables);
    }
    setVars(updated);
    setHistory((h) => [...h, `Chose "${opt.text}"`]);
    if (opt.destinationSceneId) {
      setSceneId(opt.destinationSceneId);
      setBlockIndex(0);
    } else if (currentBlock?.mergeSceneId) {
      setSceneId(currentBlock.mergeSceneId);
      setBlockIndex(0);
    } else {
      setBlockIndex((i) => i + 1);
    }
  };

  const speaker = currentBlock?.characterId
    ? project.characters.profiles.find((c) => c.id === currentBlock.characterId)
    : undefined;

  const conditionResult =
    currentBlock?.type === 'conditional' || currentBlock?.type === 'check_variable'
      ? evaluateCondition(currentBlock.condition, vars, project.variables)
      : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Interactive Script Preview"
      subtitle="Play through dialogue, test branching choices, and inspect live variable changes."
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_240px]">
        {/* Stage Viewport */}
        <div className="flex flex-col gap-3">
          <div
            className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-lg border border-[#f2b6c6]/20 p-5"
            style={{
              background:
                bgAsset?.dataUrl
                  ? `#121014 url(${bgAsset.dataUrl}) center/cover no-repeat`
                  : bgAsset?.gradientPreset ??
                    'linear-gradient(145deg, #241a21 0%, #161319 55%, #100e12 100%)',
            }}
          >
            {/* Stage header scrim */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="rounded border border-[#f2b6c6]/20 bg-[#110f12]/75 px-2.5 py-1 text-[#f5eff1] backdrop-blur-sm">
                {currentScene
                  ? `Ch ${currentScene.chapterNumber} · ${currentScene.title}`
                  : 'No scene selected'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#e3d7dc]">
                {blocks.length > 0 ? `Block ${blockIndex + 1} / ${blocks.length}` : '0 blocks'}
              </span>
            </div>

            {/* Active Sprites Row */}
            {Object.keys(visibleSprites).length > 0 && !endingReached && (
              <div className="my-4 flex items-end justify-center gap-6">
                {Object.entries(visibleSprites).map(([charId, info]) => {
                  const chr = project.characters.profiles.find((c) => c.id === charId);
                  const sprAsset = project.assets.find((a) => a.id === info.assetId);
                  if (!chr) return null;
                  const isTalking = currentBlock?.characterId === charId;
                  return (
                    <div
                      key={charId}
                      className={`flex flex-col items-center transition-opacity ${
                        isTalking ? 'opacity-100' : 'opacity-70'
                      }`}
                    >
                      {sprAsset?.dataUrl ? (
                        <img
                          src={sprAsset.dataUrl}
                          alt={chr.fullName}
                          referrerPolicy="no-referrer"
                          className="h-40 w-auto rounded object-contain"
                        />
                      ) : (
                        <div
                          className="flex h-32 w-24 flex-col items-center justify-end rounded-t-full border border-[#f2b6c6]/25 pb-3 text-center"
                          style={{
                            background:
                              sprAsset?.gradientPreset ??
                              `linear-gradient(180deg, ${chr.accentColor}33 0%, #161318 100%)`,
                          }}
                        >
                          <span className="font-display text-xs font-semibold text-[#f5eff1]">
                            {chr.nickname || chr.fullName}
                          </span>
                          <span className="text-[10px] text-[#b8adb2]">
                            {info.expression ?? 'Neutral'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Dialogue / Choice / Ending Overlay */}
            <div className="mt-auto">
              {endingReached ? (
                <div className="rounded-lg border border-[#f2b6c6]/35 bg-[#120f14]/90 p-6 text-center backdrop-blur-sm">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#f2b6c6]">
                    {endingReached.type} ending
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#f5eff1]">
                    {endingReached.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#c9bec3]">
                    {endingReached.text}
                  </p>
                  <div className="mt-5 flex justify-center gap-2">
                    <PrimaryButton type="button" onClick={resetRun}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Replay Route</span>
                    </PrimaryButton>
                    <SecondaryButton type="button" onClick={onClose}>
                      Close Preview
                    </SecondaryButton>
                  </div>
                </div>
              ) : !currentBlock ? (
                <div className="rounded-lg border border-[#f2b6c6]/18 bg-[#120f14]/85 p-5 text-center text-sm text-[#b8adb2]">
                  This scene has no script blocks yet. Add dialogue or choice blocks to preview.
                </div>
              ) : currentBlock.type === 'choice' ? (
                <div className="rounded-lg border border-[#f2b6c6]/30 bg-[#120f14]/92 p-5 backdrop-blur-sm">
                  <p className="font-display text-sm font-medium text-[#f8cfd9]">
                    {currentBlock.choicePrompt || 'Make a choice:'}
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    {(currentBlock.choices ?? []).map((opt) => {
                      const available = opt.condition
                        ? evaluateCondition(opt.condition, vars, project.variables)
                        : true;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!available}
                          onClick={() => selectChoice(opt)}
                          className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-[#f2b6c6]/25 bg-[#1e1a20] px-4 py-2.5 text-left text-sm text-[#f5eff1] transition-colors hover:border-[#f2b6c6] hover:bg-[#f2b6c6]/12 disabled:opacity-40"
                        >
                          <span>{opt.text}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#f2b6c6]" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-[#f2b6c6]/25 bg-[#120f14]/92 p-5 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-sm font-semibold"
                      style={{ color: speaker?.accentColor ?? '#f2b6c6' }}
                    >
                      {currentBlock.type === 'dialogue' || currentBlock.type === 'monologue'
                        ? speaker?.fullName ?? 'Character'
                        : currentBlock.type === 'system_message'
                          ? 'System Message'
                          : currentBlock.type === 'narration'
                            ? 'Narration'
                            : currentBlock.type.replace(/_/g, ' ')}
                    </span>
                    {currentBlock.expression && (
                      <span className="text-[11px] text-[#9f9398]">{currentBlock.expression}</span>
                    )}
                  </div>

                  <p
                    className={`mt-2 min-h-[48px] text-[15px] leading-relaxed text-[#f5eff1] ${
                      currentBlock.type === 'monologue' ? 'italic text-[#e8d5de]' : ''
                    }`}
                  >
                    {currentBlock.type === 'conditional'
                      ? conditionResult
                        ? currentBlock.thenText || 'Condition evaluated TRUE.'
                        : currentBlock.elseText || 'Condition evaluated FALSE.'
                      : currentBlock.type === 'important_event'
                        ? `${currentBlock.eventTitle ?? 'Important Event'}${currentBlock.eventSummary ? ` — ${currentBlock.eventSummary}` : ''}`
                        : currentBlock.text ||
                          activeNote ||
                          `[${currentBlock.type.replace(/_/g, ' ')} cue executed]`}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#f2b6c6]/12 pt-3">
                    <span className="text-[11px] text-[#8a7f85]">
                      {currentBlock.notes && project.metadata.settings.showDeveloperNotesInPreview
                        ? `Note: ${currentBlock.notes}`
                        : ''}
                    </span>
                    <PrimaryButton type="button" onClick={advance}>
                      <span>Continue</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </PrimaryButton>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <SecondaryButton type="button" onClick={resetRun}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart Preview</span>
            </SecondaryButton>
            <button
              type="button"
              onClick={() => setShowVars((s) => !s)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[#b8adb2] hover:text-[#f5eff1]"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>{showVars ? 'Hide' : 'Show'} branch test state</span>
            </button>
          </div>
        </div>

        {/* Branch Testing & Variable Overrides Sidebar */}
        {showVars && (
          <aside className="flex flex-col gap-4 rounded-lg border border-[#f2b6c6]/14 bg-[#141115] p-4">
            <div>
              <p className="text-xs font-medium text-[#f2b6c6]">Branch Testing</p>
              <p className="mt-0.5 text-[11px] text-[#8a7f85]">
                Override live variables to test alternate endings and conditionals.
              </p>
            </div>

            {project.variables.length === 0 ? (
              <p className="text-[11px] text-[#8a7f85]">No variables defined.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {project.variables.map((v) => (
                  <div key={v.id} className="flex flex-col gap-1">
                    <label htmlFor={`test-var-${v.id}`} className="font-mono text-[11px] text-[#c9bec3]">
                      {v.name}
                    </label>
                    {v.type === 'boolean' ? (
                      <button
                        id={`test-var-${v.id}`}
                        type="button"
                        onClick={() =>
                          setVars((prev) => ({ ...prev, [v.id]: !Boolean(prev[v.id]) }))
                        }
                        className="cursor-pointer rounded border border-[#f2b6c6]/18 bg-[#1e1a20] px-2.5 py-1 text-left font-mono text-xs text-[#f5eff1]"
                      >
                        {String(Boolean(vars[v.id]))}
                      </button>
                    ) : (
                      <input
                        id={`test-var-${v.id}`}
                        type={v.type === 'number' ? 'number' : 'text'}
                        value={String(vars[v.id] ?? '')}
                        onChange={(e) =>
                          setVars((prev) => ({
                            ...prev,
                            [v.id]: v.type === 'number' ? Number(e.target.value) : e.target.value,
                          }))
                        }
                        className="rounded border border-[#f2b6c6]/18 bg-[#1e1a20] px-2.5 py-1 font-mono text-xs text-[#f5eff1]"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#f2b6c6]/12 pt-3">
              <p className="mb-1.5 text-xs font-medium text-[#c9bec3]">Route log</p>
              {history.length === 0 ? (
                <p className="text-[11px] text-[#8a7f85]">Decisions appear here as you test.</p>
              ) : (
                <ul className="flex flex-col gap-1 text-[11px] text-[#a89da2]">
                  {history.slice(-6).map((item, i) => (
                    <li key={i} className="truncate">
                      · {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>
    </Modal>
  );
}
