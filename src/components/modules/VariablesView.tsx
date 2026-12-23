import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ConditionExpression, StoryVariable, VariableType, VNProject } from '../../types/project';
import { createInitialVariableState, evaluateCondition } from '../../utils/conditionEval';
import { createId } from '../../utils/id';
import { getVariableUsage } from '../../utils/validation';
import {
  EmptyState,
  FieldLabel,
  ModuleHeader,
  PrimaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from '../ui/Primitives';
import { ConditionBuilder } from './ScriptBlockInspector';

export function VariablesView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<VariableType>('number');
  const [initialValue, setInitialValue] = useState('0');
  const [description, setDescription] = useState('');
  const [testCond, setTestCond] = useState<ConditionExpression | undefined>(() =>
    project.variables[0]
      ? { variableId: project.variables[0].id, operator: 'gte', value: 5 }
      : undefined,
  );
  const [testValues, setTestValues] = useState<Record<string, string | number | boolean>>(() =>
    createInitialVariableState(project.variables),
  );
  const [formError, setFormError] = useState('');

  const addVariable = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/\s+/g, '_');
    if (!clean) {
      setFormError('Enter a variable name.');
      return;
    }
    if (project.variables.some((v) => v.name.toLowerCase() === clean.toLowerCase())) {
      setFormError('A variable with this name already exists.');
      return;
    }
    setFormError('');
    const parsedInitial: string | number | boolean =
      type === 'number'
        ? Number(initialValue) || 0
        : type === 'boolean'
          ? initialValue === 'true'
          : initialValue;

    const newVar: StoryVariable = {
      id: createId('var'),
      name: clean,
      type,
      initialValue: parsedInitial,
      description: description.trim(),
    };
    onChange((prev) => ({ ...prev, variables: [...prev.variables, newVar] }));
    setTestValues((prev) => ({ ...prev, [newVar.id]: parsedInitial }));
    setName('');
    setDescription('');
    setInitialValue(type === 'number' ? '0' : type === 'boolean' ? 'false' : '');
  };

  const sandboxResult = useMemo(() => {
    if (!testCond) return null;
    const merged = { ...createInitialVariableState(project.variables), ...testValues };
    return evaluateCondition(testCond, merged, project.variables);
  }, [testCond, testValues, project.variables]);

  return (
    <div className="flex flex-col gap-7">
      <ModuleHeader
        title="Variable Manager"
        subtitle="Define story flags, relationship counters, and ending variables—then pick them from dropdowns instead of writing code."
      />

      {/* Add variable form */}
      <form
        onSubmit={addVariable}
        className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5"
      >
        <h2 className="mb-4 font-display text-base font-semibold text-[#f5eff1]">
          Add Story Variable
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-3">
            <FieldLabel htmlFor="var-name">Variable name</FieldLabel>
            <TextInput
              id="var-name"
              placeholder="e.g., Ren_Trust"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError('');
              }}
              className="font-mono text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <FieldLabel htmlFor="var-type">Type</FieldLabel>
            <SelectInput
              id="var-type"
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as VariableType;
                setType(nextType);
                setInitialValue(nextType === 'number' ? '0' : nextType === 'boolean' ? 'false' : '');
              }}
            >
              <option value="number">Number</option>
              <option value="boolean">Boolean</option>
              <option value="text">Text</option>
            </SelectInput>
          </div>
          <div className="md:col-span-2">
            <FieldLabel htmlFor="var-init">Initial value</FieldLabel>
            {type === 'boolean' ? (
              <SelectInput
                id="var-init"
                value={initialValue}
                onChange={(e) => setInitialValue(e.target.value)}
              >
                <option value="false">False</option>
                <option value="true">True</option>
              </SelectInput>
            ) : (
              <TextInput
                id="var-init"
                type={type === 'number' ? 'number' : 'text'}
                value={initialValue}
                onChange={(e) => setInitialValue(e.target.value)}
              />
            )}
          </div>
          <div className="md:col-span-3">
            <FieldLabel htmlFor="var-desc">Description</FieldLabel>
            <TextInput
              id="var-desc"
              placeholder="What this variable tracks"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex items-end md:col-span-2">
            <PrimaryButton type="submit" className="w-full h-[38px]">
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </PrimaryButton>
          </div>
        </div>
        {formError && <p className="mt-2 text-xs text-[#f28b96]">{formError}</p>}
      </form>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        {/* Variables table */}
        <div>
          {project.variables.length === 0 ? (
            <EmptyState
              title="No variables yet"
              description="Add trust counters, romance flags, or clue counts to power branching choices and multiple endings."
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#f2b6c6]/14 bg-[#171418]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[#f2b6c6]/12 text-[#8a7f85]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Variable</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Initial</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Script usage</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2b6c6]/10">
                  {project.variables.map((v) => {
                    const usage = getVariableUsage(project, v.id);
                    return (
                      <tr key={v.id} className="hover:bg-[#1e1a20]">
                        <td className="px-4 py-3.5">
                          <input
                            aria-label={`Edit name for ${v.name}`}
                            value={v.name}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                variables: prev.variables.map((item) =>
                                  item.id === v.id ? { ...item, name: e.target.value } : item,
                                ),
                              }))
                            }
                            className="w-full bg-transparent font-mono text-xs font-medium text-[#f5eff1] focus:outline-none"
                          />
                          {v.description && (
                            <p className="mt-0.5 text-[11px] text-[#8a7f85]">{v.description}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 capitalize text-[#b8adb2]">
                          {v.type}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono tabular-nums text-[#f2b6c6]">
                          {v.type === 'boolean' ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  variables: prev.variables.map((item) =>
                                    item.id === v.id
                                      ? { ...item, initialValue: !Boolean(item.initialValue) }
                                      : item,
                                  ),
                                }))
                              }
                              className="cursor-pointer rounded border border-[#f2b6c6]/20 px-2 py-0.5"
                            >
                              {String(Boolean(v.initialValue))}
                            </button>
                          ) : (
                            String(v.initialValue)
                          )}
                        </td>
                        <td className="hidden px-4 py-3.5 text-[#a89da2] sm:table-cell">
                          {usage.length === 0 ? (
                            <span className="text-[#7e7379]">Unused</span>
                          ) : (
                            <span className="tabular-nums">
                              {usage.length} reference{usage.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            aria-label={`Delete variable ${v.name}`}
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                variables: prev.variables.filter((item) => item.id !== v.id),
                              }))
                            }
                            className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Visual Condition Builder Sandbox */}
        <aside className="flex flex-col gap-4 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#f5eff1]">
              Condition Tester
            </h2>
            <p className="mt-1 text-xs text-[#9f9398]">
              Preview how conditional rules evaluate before attaching them to scenes or endings.
            </p>
          </div>

          <ConditionBuilder
            label="Test condition"
            value={testCond}
            variables={project.variables}
            onChange={setTestCond}
          />

          {testCond && (
            <div className="rounded-md border border-[#f2b6c6]/12 bg-[#141115] p-3">
              <p className="text-[11px] text-[#9f9398]">Simulated current value</p>
              <div className="mt-1.5">
                {(() => {
                  const def = project.variables.find((v) => v.id === testCond.variableId);
                  if (!def) return null;
                  const cur = testValues[def.id] ?? def.initialValue;
                  return def.type === 'boolean' ? (
                    <SelectInput
                      value={String(cur)}
                      onChange={(e) =>
                        setTestValues((prev) => ({ ...prev, [def.id]: e.target.value === 'true' }))
                      }
                    >
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </SelectInput>
                  ) : (
                    <TextInput
                      type={def.type === 'number' ? 'number' : 'text'}
                      value={String(cur)}
                      onChange={(e) =>
                        setTestValues((prev) => ({
                          ...prev,
                          [def.id]: def.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                    />
                  );
                })()}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#f2b6c6]/10 pt-2.5 text-xs">
                <span className="text-[#b8adb2]">Evaluated result</span>
                <span
                  className={`font-mono font-semibold ${
                    sandboxResult ? 'text-[#9fd4b6]' : 'text-[#f2a8b8]'
                  }`}
                >
                  Condition: {sandboxResult ? 'TRUE' : 'FALSE'}
                </span>
              </div>
            </div>
          )}

          <div>
            <FieldLabel>Developer note</FieldLabel>
            <TextArea
              rows={2}
              placeholder="Tip: Renaming a variable keeps all script block links intact because references use unique IDs."
              readOnly
              value="Renaming a variable keeps every script condition and choice link intact via unique IDs."
              className="text-xs text-[#8a7f85]"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
