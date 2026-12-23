import React from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import type {
  ChoiceOption,
  ConditionExpression,
  ConditionOperator,
  InfoStatus,
  ScriptBlock,
  VariableMutationOp,
  VNProject,
} from '../../types/project';
import { getBlockDefinition } from '../../utils/blockCatalog';
import { OPERATOR_LABELS } from '../../utils/conditionEval';
import { createId } from '../../utils/id';
import {
  FieldLabel,
  SecondaryButton,
  SelectInput,
  StatusSelector,
  TextArea,
  TextInput,
} from '../ui/Primitives';

export function ConditionBuilder({
  label,
  value,
  variables,
  onChange,
}: {
  label: string;
  value?: ConditionExpression;
  variables: VNProject['variables'];
  onChange: (next?: ConditionExpression) => void;
}) {
  const selectedVar = variables.find((v) => v.id === value?.variableId);

  return (
    <div className="rounded-md border border-[#f2b6c6]/14 bg-[#141115] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#f2b6c6]">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="cursor-pointer text-[11px] text-[#8a7f85] hover:text-[#f28b96]"
          >
            Clear
          </button>
        )}
      </div>

      {variables.length === 0 ? (
        <p className="text-[11px] text-[#8a7f85]">
          Create a variable in Variables first to build conditions.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <SelectInput
            aria-label={`${label} variable`}
            value={value?.variableId ?? ''}
            onChange={(e) => {
              const variableId = e.target.value;
              if (!variableId) {
                onChange(undefined);
                return;
              }
              const def = variables.find((v) => v.id === variableId);
              onChange({
                variableId,
                operator: def?.type === 'number' ? 'gte' : 'eq',
                value: def?.type === 'boolean' ? true : def?.type === 'number' ? 1 : '',
              });
            }}
          >
            <option value="">No condition</option>
            {variables.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.type})
              </option>
            ))}
          </SelectInput>

          {value && selectedVar && (
            <div className="grid grid-cols-2 gap-2">
              <SelectInput
                aria-label={`${label} operator`}
                value={value.operator}
                onChange={(e) =>
                  onChange({ ...value, operator: e.target.value as ConditionOperator })
                }
              >
                {(Object.keys(OPERATOR_LABELS) as ConditionOperator[])
                  .filter((op) =>
                    selectedVar.type === 'boolean'
                      ? op === 'eq' || op === 'neq'
                      : selectedVar.type === 'text'
                        ? op === 'eq' || op === 'neq' || op === 'contains'
                        : true,
                  )
                  .map((op) => (
                    <option key={op} value={op}>
                      {OPERATOR_LABELS[op]}
                    </option>
                  ))}
              </SelectInput>

              {selectedVar.type === 'boolean' ? (
                <SelectInput
                  aria-label={`${label} boolean value`}
                  value={String(value.value)}
                  onChange={(e) => onChange({ ...value, value: e.target.value === 'true' })}
                >
                  <option value="true">True</option>
                  <option value="false">False</option>
                </SelectInput>
              ) : (
                <TextInput
                  aria-label={`${label} value`}
                  type={selectedVar.type === 'number' ? 'number' : 'text'}
                  value={String(value.value)}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      value: selectedVar.type === 'number' ? Number(e.target.value) : e.target.value,
                    })
                  }
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ScriptBlockInspector({
  block,
  blockIndex,
  project,
  onUpdate,
  onDuplicate,
  onDelete,
}: {
  block: ScriptBlock;
  blockIndex: number;
  project: VNProject;
  onUpdate: (patch: Partial<ScriptBlock>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const def = getBlockDefinition(block.type);
  const selectedChar = project.characters.profiles.find((c) => c.id === block.characterId);
  const expressionOptions = selectedChar?.expressions?.length
    ? selectedChar.expressions
    : ['Neutral', 'Happy', 'Surprised', 'Thoughtful', 'Serious', 'Sad'];

  const renderSceneOptions = () => (
    <>
      <option value="">Select destination scene…</option>
      {project.chapters.map((ch) => (
        <optgroup key={ch.id} label={`Chapter ${ch.number}: ${ch.title}`}>
          {ch.scenes.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.title}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );

  const renderAssetSelect = (category: string | string[], labelText: string) => {
    const cats = Array.isArray(category) ? category : [category];
    const items = project.assets.filter((a) => cats.includes(a.category));
    return (
      <div>
        <FieldLabel htmlFor="blk-asset">{labelText}</FieldLabel>
        <SelectInput
          id="blk-asset"
          value={block.assetId ?? ''}
          onChange={(e) => onUpdate({ assetId: e.target.value || undefined })}
        >
          <option value="">None selected</option>
          {items.map((a) => (
            <option key={a.id} value={a.id}>
              {cats.length > 1 ? `${a.name} (${a.category})` : a.name}
            </option>
          ))}
        </SelectInput>
        {items.length === 0 && (
          <p className="mt-1 text-[11px] text-[#8a7f85]">
            Add matching assets in the Assets module to pick them here.
          </p>
        )}
      </div>
    );
  };

  const renderCharacterSelect = (labelText = 'Character') => (
    <div>
      <FieldLabel htmlFor="blk-char">{labelText}</FieldLabel>
      <SelectInput
        id="blk-char"
        value={block.characterId ?? ''}
        onChange={(e) => onUpdate({ characterId: e.target.value || undefined })}
      >
        <option value="">Select character…</option>
        {project.characters.profiles.map((c) => (
          <option key={c.id} value={c.id}>
            {c.fullName}
          </option>
        ))}
      </SelectInput>
    </div>
  );

  const updateChoiceOption = (optId: string, patch: Partial<ChoiceOption>) => {
    onUpdate({
      choices: (block.choices ?? []).map((opt) => (opt.id === optId ? { ...opt, ...patch } : opt)),
    });
  };

  const addChoiceOption = () => {
    const nextIdx = (block.choices?.length ?? 0) + 1;
    const firstCh = project.chapters[0]?.id;
    const firstSc = project.chapters[0]?.scenes[0]?.id;
    onUpdate({
      choices: [
        ...(block.choices ?? []),
        {
          id: createId('opt'),
          text: `Option ${String.fromCharCode(64 + nextIdx)}`,
          branchId: `branch_${nextIdx}`,
          destinationChapterId: firstCh,
          destinationSceneId: firstSc,
          variableChanges: [],
          notes: '',
        },
      ],
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#f2b6c6]/12 pb-3">
        <div>
          <p className="font-mono text-[11px] text-[#f2b6c6]">
            Block #{String(blockIndex + 1).padStart(3, '0')} · {def.category}
          </p>
          <h3 className="mt-0.5 font-display text-base font-semibold text-[#f5eff1]">
            {def.label}
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate block"
            aria-label="Duplicate selected block"
            className="cursor-pointer rounded p-1.5 text-[#b8adb2] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete block"
            aria-label="Delete selected block"
            className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Block-specific fields */}
      {block.type === 'dialogue' && (
        <>
          {renderCharacterSelect()}
          <div>
            <FieldLabel htmlFor="blk-text">Dialogue text</FieldLabel>
            <TextArea
              id="blk-text"
              rows={4}
              placeholder="Write what this character says…"
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="blk-expr">Expression</FieldLabel>
              <SelectInput
                id="blk-expr"
                value={block.expression ?? 'Neutral'}
                onChange={(e) => onUpdate({ expression: e.target.value })}
              >
                {expressionOptions.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="blk-pos">Sprite position</FieldLabel>
              <SelectInput
                id="blk-pos"
                value={block.position ?? 'center'}
                onChange={(e) => onUpdate({ position: e.target.value as ScriptBlock['position'] })}
              >
                <option value="left">Left</option>
                <option value="center-left">Center-Left</option>
                <option value="center">Center</option>
                <option value="center-right">Center-Right</option>
                <option value="right">Right</option>
                <option value="offscreen">Offscreen</option>
              </SelectInput>
            </div>
          </div>
        </>
      )}

      {(block.type === 'narration' || block.type === 'system_message') && (
        <div>
          <FieldLabel htmlFor="blk-nar">
            {block.type === 'narration' ? 'Narration text' : 'System / chat message'}
          </FieldLabel>
          <TextArea
            id="blk-nar"
            rows={4}
            placeholder={
              block.type === 'narration'
                ? 'Describe atmosphere, action, or pacing…'
                : 'e.g., New message received from @camellia_ink'
            }
            value={block.text ?? ''}
            onChange={(e) => onUpdate({ text: e.target.value })}
          />
        </div>
      )}

      {block.type === 'monologue' && (
        <>
          {renderCharacterSelect('Thinking character')}
          <div>
            <FieldLabel htmlFor="blk-mono">Internal thought</FieldLabel>
            <TextArea
              id="blk-mono"
              rows={4}
              placeholder="Private thought shown in italics…"
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {(block.type === 'background' || block.type === 'cg' || block.type === 'unlock_cg') && (
        <>
          {renderAssetSelect(
            block.type === 'background' ? 'background' : 'cg',
            block.type === 'background' ? 'Background asset' : 'CG / Illustration asset',
          )}
          {block.type !== 'unlock_cg' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="blk-trans">Transition</FieldLabel>
                <SelectInput
                  id="blk-trans"
                  value={block.transitionType ?? 'crossfade'}
                  onChange={(e) =>
                    onUpdate({ transitionType: e.target.value as ScriptBlock['transitionType'] })
                  }
                >
                  <option value="cut">Cut</option>
                  <option value="crossfade">Crossfade</option>
                  <option value="dissolve">Dissolve</option>
                  <option value="wipe-left">Wipe Left</option>
                  <option value="fade-black">Fade Black</option>
                </SelectInput>
              </div>
              <div>
                <FieldLabel htmlFor="blk-dur">Duration (ms)</FieldLabel>
                <TextInput
                  id="blk-dur"
                  type="number"
                  step={100}
                  min={0}
                  value={block.durationMs ?? 600}
                  onChange={(e) => onUpdate({ durationMs: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
          )}
        </>
      )}

      {block.type === 'show_sprite' && (
        <>
          {renderCharacterSelect()}
          {renderAssetSelect('sprite', 'Sprite asset')}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="blk-sexpr">Expression</FieldLabel>
              <SelectInput
                id="blk-sexpr"
                value={block.expression ?? 'Neutral'}
                onChange={(e) => onUpdate({ expression: e.target.value })}
              >
                {expressionOptions.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="blk-spos">Position</FieldLabel>
              <SelectInput
                id="blk-spos"
                value={block.position ?? 'center'}
                onChange={(e) => onUpdate({ position: e.target.value as ScriptBlock['position'] })}
              >
                <option value="left">Left</option>
                <option value="center-left">Center-Left</option>
                <option value="center">Center</option>
                <option value="center-right">Center-Right</option>
                <option value="right">Right</option>
              </SelectInput>
            </div>
          </div>
        </>
      )}

      {block.type === 'sprite_expression' && (
        <>
          {renderCharacterSelect()}
          <div>
            <FieldLabel htmlFor="blk-ex-only">New expression</FieldLabel>
            <SelectInput
              id="blk-ex-only"
              value={block.expression ?? 'Neutral'}
              onChange={(e) => onUpdate({ expression: e.target.value })}
            >
              {expressionOptions.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </SelectInput>
          </div>
        </>
      )}

      {block.type === 'sprite_position' && (
        <>
          {renderCharacterSelect()}
          <div>
            <FieldLabel htmlFor="blk-pos-only">Target position</FieldLabel>
            <SelectInput
              id="blk-pos-only"
              value={block.position ?? 'center'}
              onChange={(e) => onUpdate({ position: e.target.value as ScriptBlock['position'] })}
            >
              <option value="left">Left</option>
              <option value="center-left">Center-Left</option>
              <option value="center">Center</option>
              <option value="center-right">Center-Right</option>
              <option value="right">Right</option>
            </SelectInput>
          </div>
        </>
      )}

      {block.type === 'sprite_movement' && (
        <>
          {renderCharacterSelect()}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="blk-mov">Movement</FieldLabel>
              <SelectInput
                id="blk-mov"
                value={block.movement ?? 'slide-right'}
                onChange={(e) => onUpdate({ movement: e.target.value as ScriptBlock['movement'] })}
              >
                <option value="enter-left">Enter Left</option>
                <option value="enter-right">Enter Right</option>
                <option value="slide-left">Slide Left</option>
                <option value="slide-right">Slide Right</option>
                <option value="hop">Hop</option>
                <option value="shake">Shake</option>
                <option value="fade-in">Fade In</option>
                <option value="fade-out">Fade Out</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="blk-mdur">Duration (ms)</FieldLabel>
              <TextInput
                id="blk-mdur"
                type="number"
                step={50}
                value={block.durationMs ?? 400}
                onChange={(e) => onUpdate({ durationMs: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
        </>
      )}

      {block.type === 'hide_sprite' && renderCharacterSelect()}

      {(block.type === 'play_bgm' || block.type === 'play_sfx' || block.type === 'voice') && (
        <>
          {block.type === 'voice' && renderCharacterSelect('Speaker')}
          {renderAssetSelect(
            block.type === 'play_bgm' ? 'bgm' : block.type === 'play_sfx' ? 'sfx' : 'voice',
            'Audio asset',
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="blk-vol">Volume ({Math.round((block.audioVolume ?? 0.8) * 100)}%)</FieldLabel>
              <input
                id="blk-vol"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={block.audioVolume ?? 0.8}
                onChange={(e) => onUpdate({ audioVolume: Number(e.target.value) })}
                className="mt-2 w-full accent-[#f2b6c6]"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs text-[#f5eff1]">
              <input
                type="checkbox"
                checked={Boolean(block.loop)}
                onChange={(e) => onUpdate({ loop: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#f2b6c6]"
              />
              <span>Loop audio</span>
            </label>
          </div>
        </>
      )}

      {(block.type === 'stop_bgm' || block.type === 'wait') && (
        <div>
          <FieldLabel htmlFor="blk-wait">
            {block.type === 'stop_bgm' ? 'Fade out duration (ms)' : 'Pause duration (ms)'}
          </FieldLabel>
          <TextInput
            id="blk-wait"
            type="number"
            step={100}
            min={0}
            value={block.durationMs ?? 800}
            onChange={(e) => onUpdate({ durationMs: Number(e.target.value) || 0 })}
          />
        </div>
      )}

      {block.type === 'screen_effect' && (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <FieldLabel htmlFor="blk-fx">Effect</FieldLabel>
            <SelectInput
              id="blk-fx"
              value={block.effectType ?? 'fade-black'}
              onChange={(e) =>
                onUpdate({ effectType: e.target.value as ScriptBlock['effectType'] })
              }
            >
              <option value="fade-black">Fade Black</option>
              <option value="fade-white">Fade White</option>
              <option value="shake">Screen Shake</option>
              <option value="flash">Flash</option>
              <option value="zoom">Zoom</option>
              <option value="blur">Blur</option>
              <option value="rain">Rain Overlay</option>
            </SelectInput>
          </div>
          <div>
            <FieldLabel htmlFor="blk-fxdur">Duration (ms)</FieldLabel>
            <TextInput
              id="blk-fxdur"
              type="number"
              step={100}
              value={block.durationMs ?? 500}
              onChange={(e) => onUpdate({ durationMs: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      )}

      {block.type === 'transition' && (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <FieldLabel htmlFor="blk-tr">Transition style</FieldLabel>
            <SelectInput
              id="blk-tr"
              value={block.transitionType ?? 'dissolve'}
              onChange={(e) =>
                onUpdate({ transitionType: e.target.value as ScriptBlock['transitionType'] })
              }
            >
              <option value="cut">Cut</option>
              <option value="crossfade">Crossfade</option>
              <option value="dissolve">Dissolve</option>
              <option value="wipe-left">Wipe Left</option>
              <option value="fade-black">Fade to Black</option>
            </SelectInput>
          </div>
          <div>
            <FieldLabel htmlFor="blk-trdur">Duration (ms)</FieldLabel>
            <TextInput
              id="blk-trdur"
              type="number"
              step={50}
              value={block.durationMs ?? 650}
              onChange={(e) => onUpdate({ durationMs: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      )}

      {/* CHOICE & BRANCHING BUILDER */}
      {block.type === 'choice' && (
        <div className="flex flex-col gap-3">
          <div>
            <FieldLabel htmlFor="blk-cprompt">Choice prompt</FieldLabel>
            <TextInput
              id="blk-cprompt"
              value={block.choicePrompt ?? ''}
              onChange={(e) => onUpdate({ choicePrompt: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c9bec3]">
              Options ({block.choices?.length ?? 0})
            </span>
            <SecondaryButton type="button" onClick={addChoiceOption} className="px-2.5 py-1 text-[11px]">
              <Plus className="h-3 w-3" />
              <span>Add Option</span>
            </SecondaryButton>
          </div>

          <div className="flex flex-col gap-3">
            {(block.choices ?? []).map((opt, idx) => (
              <div
                key={opt.id}
                className="flex flex-col gap-2.5 rounded-md border border-[#f2b6c6]/18 bg-[#141115] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[#f2b6c6]">
                    Option {String.fromCharCode(65 + idx)}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove choice option"
                    onClick={() =>
                      onUpdate({
                        choices: (block.choices ?? []).filter((o) => o.id !== opt.id),
                      })
                    }
                    className="cursor-pointer text-[#8a7f85] hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>

                <TextInput
                  placeholder="Choice button text"
                  value={opt.text}
                  onChange={(e) => updateChoiceOption(opt.id, { text: e.target.value })}
                />

                <div className="grid grid-cols-1 gap-2">
                  <FieldLabel>Branch ID</FieldLabel>
                  <TextInput
                    placeholder="e.g., branch_trust"
                    value={opt.branchId}
                    onChange={(e) => updateChoiceOption(opt.id, { branchId: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>

                <div>
                  <FieldLabel>Destination scene</FieldLabel>
                  <SelectInput
                    value={opt.destinationSceneId ?? ''}
                    onChange={(e) => {
                      const scId = e.target.value || undefined;
                      const ch = project.chapters.find((c) => c.scenes.some((s) => s.id === scId));
                      updateChoiceOption(opt.id, {
                        destinationSceneId: scId,
                        destinationChapterId: ch?.id,
                      });
                    }}
                  >
                    {renderSceneOptions()}
                  </SelectInput>
                </div>

                {/* Variable changes */}
                <div className="border-t border-[#f2b6c6]/10 pt-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] text-[#b8adb2]">Variable changes</span>
                    {project.variables.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateChoiceOption(opt.id, {
                            variableChanges: [
                              ...opt.variableChanges,
                              {
                                variableId: project.variables[0].id,
                                operation:
                                  project.variables[0].type === 'number' ? 'add' : 'set',
                                value: project.variables[0].type === 'boolean' ? true : 1,
                              },
                            ],
                          })
                        }
                        className="cursor-pointer text-[11px] text-[#f2b6c6] hover:underline"
                      >
                        + Add effect
                      </button>
                    )}
                  </div>
                  {opt.variableChanges.map((vc, vcIdx) => (
                    <div key={`${opt.id}_vc_${vcIdx}`} className="mb-1.5 grid grid-cols-[1fr_72px_54px_20px] gap-1">
                      <SelectInput
                        value={vc.variableId}
                        onChange={(e) => {
                          const next = [...opt.variableChanges];
                          next[vcIdx] = { ...vc, variableId: e.target.value };
                          updateChoiceOption(opt.id, { variableChanges: next });
                        }}
                        className="px-1.5 py-1 text-[11px]"
                      >
                        {project.variables.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </SelectInput>
                      <SelectInput
                        value={vc.operation}
                        onChange={(e) => {
                          const next = [...opt.variableChanges];
                          next[vcIdx] = {
                            ...vc,
                            operation: e.target.value as VariableMutationOp,
                          };
                          updateChoiceOption(opt.id, { variableChanges: next });
                        }}
                        className="px-1 py-1 text-[11px]"
                      >
                        <option value="add">add</option>
                        <option value="subtract">sub</option>
                        <option value="set">set</option>
                        <option value="toggle">toggle</option>
                      </SelectInput>
                      <TextInput
                        value={String(vc.value)}
                        onChange={(e) => {
                          const next = [...opt.variableChanges];
                          next[vcIdx] = { ...vc, value: e.target.value };
                          updateChoiceOption(opt.id, { variableChanges: next });
                        }}
                        className="px-1.5 py-1 text-[11px]"
                      />
                      <button
                        type="button"
                        aria-label="Remove variable change"
                        onClick={() =>
                          updateChoiceOption(opt.id, {
                            variableChanges: opt.variableChanges.filter((_, i) => i !== vcIdx),
                          })
                        }
                        className="cursor-pointer text-[#8a7f85] hover:text-[#f28b96]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#f2b6c6]/12 pt-3">
            <FieldLabel htmlFor="blk-merge">After branches merge, continue to</FieldLabel>
            <SelectInput
              id="blk-merge"
              value={block.mergeSceneId ?? ''}
              onChange={(e) => {
                const scId = e.target.value || undefined;
                const ch = project.chapters.find((c) => c.scenes.some((s) => s.id === scId));
                onUpdate({ mergeSceneId: scId, mergeChapterId: ch?.id });
              }}
            >
              {renderSceneOptions()}
            </SelectInput>
          </div>
        </div>
      )}

      {(block.type === 'conditional' || block.type === 'check_variable') && (
        <>
          <ConditionBuilder
            label="IF Condition"
            value={block.condition}
            variables={project.variables}
            onChange={(next) => onUpdate({ condition: next })}
          />
          <div>
            <FieldLabel htmlFor="blk-then">If TRUE — show text</FieldLabel>
            <TextArea
              id="blk-then"
              rows={2}
              value={block.thenText ?? ''}
              onChange={(e) => onUpdate({ thenText: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-then-sc">If TRUE — optional jump</FieldLabel>
            <SelectInput
              id="blk-then-sc"
              value={block.thenSceneId ?? ''}
              onChange={(e) => onUpdate({ thenSceneId: e.target.value || undefined })}
            >
              {renderSceneOptions()}
            </SelectInput>
          </div>
          <div>
            <FieldLabel htmlFor="blk-else">ELSE — show text</FieldLabel>
            <TextArea
              id="blk-else"
              rows={2}
              value={block.elseText ?? ''}
              onChange={(e) => onUpdate({ elseText: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-else-sc">ELSE — optional jump</FieldLabel>
            <SelectInput
              id="blk-else-sc"
              value={block.elseSceneId ?? ''}
              onChange={(e) => onUpdate({ elseSceneId: e.target.value || undefined })}
            >
              {renderSceneOptions()}
            </SelectInput>
          </div>
        </>
      )}

      {block.type === 'set_variable' && (
        <div className="flex flex-col gap-3 rounded-md border border-[#f2b6c6]/14 bg-[#141115] p-3">
          <FieldLabel htmlFor="blk-mvar">Variable to change</FieldLabel>
          <SelectInput
            id="blk-mvar"
            value={block.mutation?.variableId ?? ''}
            onChange={(e) =>
              onUpdate({
                mutation: {
                  variableId: e.target.value,
                  operation: block.mutation?.operation ?? 'add',
                  value: block.mutation?.value ?? 1,
                },
              })
            }
          >
            <option value="">Select variable…</option>
            {project.variables.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.type})
              </option>
            ))}
          </SelectInput>
          {block.mutation && (
            <div className="grid grid-cols-2 gap-2">
              <SelectInput
                value={block.mutation.operation}
                onChange={(e) =>
                  onUpdate({
                    mutation: {
                      ...block.mutation!,
                      operation: e.target.value as VariableMutationOp,
                    },
                  })
                }
              >
                <option value="set">Set to</option>
                <option value="add">Add (+)</option>
                <option value="subtract">Subtract (-)</option>
                <option value="toggle">Toggle</option>
              </SelectInput>
              <TextInput
                value={String(block.mutation.value)}
                onChange={(e) =>
                  onUpdate({ mutation: { ...block.mutation!, value: e.target.value } })
                }
              />
            </div>
          )}
        </div>
      )}

      {(block.type === 'jump_scene' || block.type === 'call_scene') && (
        <div>
          <FieldLabel htmlFor="blk-dest">Target scene</FieldLabel>
          <SelectInput
            id="blk-dest"
            value={block.targetSceneId ?? ''}
            onChange={(e) => {
              const scId = e.target.value || undefined;
              const ch = project.chapters.find((c) => c.scenes.some((s) => s.id === scId));
              onUpdate({ targetSceneId: scId, targetChapterId: ch?.id });
            }}
          >
            {renderSceneOptions()}
          </SelectInput>
        </div>
      )}

      {block.type === 'ending' && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel htmlFor="blk-etitle">Ending title</FieldLabel>
              <TextInput
                id="blk-etitle"
                value={block.endingTitle ?? ''}
                onChange={(e) => onUpdate({ endingTitle: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel htmlFor="blk-etype">Ending type</FieldLabel>
              <SelectInput
                id="blk-etype"
                value={block.endingType ?? 'good'}
                onChange={(e) =>
                  onUpdate({ endingType: e.target.value as ScriptBlock['endingType'] })
                }
              >
                <option value="true">True</option>
                <option value="good">Good</option>
                <option value="neutral">Neutral</option>
                <option value="bad">Bad</option>
                <option value="secret">Secret</option>
              </SelectInput>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="blk-edesc">Ending caption</FieldLabel>
            <TextArea
              id="blk-edesc"
              rows={3}
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {block.type === 'important_event' && (
        <>
          <div>
            <FieldLabel htmlFor="blk-evtitle">Event title</FieldLabel>
            <TextInput
              id="blk-evtitle"
              value={block.eventTitle ?? ''}
              onChange={(e) => onUpdate({ eventTitle: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-evsum">Event summary</FieldLabel>
            <TextArea
              id="blk-evsum"
              rows={3}
              value={block.eventSummary ?? ''}
              onChange={(e) => onUpdate({ eventSummary: e.target.value })}
            />
          </div>
        </>
      )}

      {block.type === 'relationship_change' && (
        <>
          {renderCharacterSelect('From character')}
          <div>
            <FieldLabel htmlFor="blk-rtgt">Toward character</FieldLabel>
            <SelectInput
              id="blk-rtgt"
              value={block.relationshipTargetId ?? ''}
              onChange={(e) =>
                onUpdate({ relationshipTargetId: e.target.value || undefined })
              }
            >
              <option value="">Select character…</option>
              {project.characters.profiles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <FieldLabel htmlFor="blk-rdelta">Delta</FieldLabel>
            <TextInput
              id="blk-rdelta"
              type="number"
              value={block.relationshipDelta ?? 1}
              onChange={(e) => onUpdate({ relationshipDelta: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-rnote">Narrative note</FieldLabel>
            <TextInput
              id="blk-rnote"
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {block.type === 'achievement' && (
        <>
          <div>
            <FieldLabel htmlFor="blk-ach">Achievement name</FieldLabel>
            <TextInput
              id="blk-ach"
              value={block.achievementTitle ?? ''}
              onChange={(e) => onUpdate({ achievementTitle: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-achd">Unlock description</FieldLabel>
            <TextInput
              id="blk-achd"
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {block.type === 'unlock_memory' && (
        <>
          <div>
            <FieldLabel htmlFor="blk-mem">Memory title</FieldLabel>
            <TextInput
              id="blk-mem"
              value={block.memoryTitle ?? ''}
              onChange={(e) => onUpdate({ memoryTitle: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-memd">Memory text</FieldLabel>
            <TextArea
              id="blk-memd"
              rows={2}
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {block.type === 'chapter_complete' && (
        <div>
          <FieldLabel htmlFor="blk-cc">Completion message</FieldLabel>
          <TextInput
            id="blk-cc"
            value={block.text ?? ''}
            onChange={(e) => onUpdate({ text: e.target.value })}
          />
        </div>
      )}

      {block.type === 'custom_event' && (
        <>
          <div>
            <FieldLabel htmlFor="blk-ctag">Custom event key</FieldLabel>
            <TextInput
              id="blk-ctag"
              value={block.customTag ?? ''}
              onChange={(e) => onUpdate({ customTag: e.target.value })}
              className="font-mono text-xs"
            />
          </div>
          <div>
            <FieldLabel htmlFor="blk-cval">Payload / description</FieldLabel>
            <TextArea
              id="blk-cval"
              rows={2}
              value={block.text ?? ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </div>
        </>
      )}

      {/* Common Additional Settings */}
      <div className="mt-1 flex flex-col gap-3 border-t border-[#f2b6c6]/12 pt-4">
        <p className="text-xs font-medium text-[#b8adb2]">Additional settings</p>

        <StatusSelector
          label="Canon status"
          value={block.status ?? 'confirmed'}
          onChange={(next: InfoStatus) => onUpdate({ status: next })}
        />

        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#f5eff1]">
          <input
            type="checkbox"
            checked={Boolean(block.flaggedImportant)}
            onChange={(e) => onUpdate({ flaggedImportant: e.target.checked })}
            className="h-3.5 w-3.5 accent-[#f2b6c6]"
          />
          <span>Flag as important event</span>
        </label>

        {block.type !== 'conditional' && block.type !== 'check_variable' && (
          <ConditionBuilder
            label="Attach variable condition (optional)"
            value={block.attachedCondition}
            variables={project.variables}
            onChange={(next) => onUpdate({ attachedCondition: next })}
          />
        )}

        <div>
          <FieldLabel htmlFor="blk-notes" hint="Hidden from players">
            Developer notes
          </FieldLabel>
          <TextArea
            id="blk-notes"
            rows={2}
            placeholder="Notes, pacing cues, or future revisions…"
            value={block.notes ?? ''}
            onChange={(e) => onUpdate({ notes: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
