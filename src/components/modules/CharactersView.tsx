import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CharacterProfile,
  CharacterRelationship,
  InfoStatus,
  KnowledgeRecord,
  VNProject,
} from '../../types/project';
import { createId } from '../../utils/id';
import { getCharacterAppearances } from '../../utils/validation';
import {
  EmptyState,
  FieldLabel,
  LineTabs,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  StatusSelector,
  StatusText,
  TextArea,
  TextInput,
} from '../ui/Primitives';

const PALETTE = ['#f2b6c6', '#a8cbd4', '#e6c88a', '#9fd4b6', '#c9b3df', '#e8a89a'];

export function CharactersView({
  project,
  onChange,
  onOpenScene,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
  onOpenScene: (chapterId: string, sceneId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    project.characters.profiles[0]?.id ?? null,
  );
  const [subTab, setSubTab] = useState<'basic' | 'background' | 'knowledge' | 'relationships' | 'appearances'>('basic');
  const [exprInput, setExprInput] = useState('');

  const selected = project.characters.profiles.find((c) => c.id === selectedId) ?? null;

  const appearances = useMemo(
    () => (selected ? getCharacterAppearances(project, selected.id) : []),
    [project, selected],
  );

  const charKnowledge = useMemo(
    () =>
      selected
        ? project.characters.knowledgeRecords.filter((k) => k.characterId === selected.id)
        : [],
    [project.characters.knowledgeRecords, selected],
  );

  const charRelationships = useMemo(
    () =>
      selected
        ? project.characters.relationships.filter(
            (r) => r.fromCharacterId === selected.id || r.toCharacterId === selected.id,
          )
        : [],
    [project.characters.relationships, selected],
  );

  const addCharacter = () => {
    const idx = project.characters.profiles.length;
    const profile: CharacterProfile = {
      id: createId('chr'),
      fullName: `New Character ${idx + 1}`,
      nickname: '',
      age: '',
      gender: '',
      pronouns: '',
      occupation: '',
      role: 'Supporting',
      accentColor: PALETTE[idx % PALETTE.length],
      appearance: '',
      personality: '',
      background: {
        family: '',
        education: '',
        residence: '',
        personalHistory: '',
        motivations: '',
        goals: '',
        fears: '',
        secrets: '',
      },
      expressions: ['Neutral', 'Happy', 'Surprised', 'Serious'],
      status: 'proposed',
      notes: '',
    };
    onChange((prev) => ({
      ...prev,
      characters: {
        ...prev.characters,
        profiles: [...prev.characters.profiles, profile],
      },
    }));
    setSelectedId(profile.id);
    setSubTab('basic');
  };

  const updateChar = (id: string, patch: Partial<CharacterProfile>) => {
    onChange((prev) => ({
      ...prev,
      characters: {
        ...prev.characters,
        profiles: prev.characters.profiles.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      },
    }));
  };

  const addKnowledgeRecord = () => {
    if (!selected) return;
    const rec: KnowledgeRecord = {
      id: createId('knw'),
      characterId: selected.id,
      subject: 'New secret or fact',
      knows: '',
      doesNotKnow: '',
      believes: '',
      misunderstands: '',
      howDiscovered: '',
      status: 'proposed',
    };
    onChange((prev) => ({
      ...prev,
      characters: {
        ...prev.characters,
        knowledgeRecords: [...prev.characters.knowledgeRecords, rec],
      },
    }));
  };

  const addRelationship = () => {
    if (!selected) return;
    const other = project.characters.profiles.find((c) => c.id !== selected.id);
    if (!other) return;
    const rel: CharacterRelationship = {
      id: createId('rel'),
      fromCharacterId: selected.id,
      toCharacterId: other.id,
      type: 'Acquaintance',
      currentStatus: 'Neutral',
      sharedHistory: '',
      conflicts: '',
      development: '',
      affinity: 10,
      status: 'proposed',
    };
    onChange((prev) => ({
      ...prev,
      characters: {
        ...prev.characters,
        relationships: [...prev.characters.relationships, rel],
      },
    }));
  };

  // SVG Relationship Diagram node coordinates
  const diagramNodes = useMemo(() => {
    const profiles = project.characters.profiles;
    const cx = 240;
    const cy = 150;
    const radius = Math.min(115, 65 + profiles.length * 10);
    return profiles.map((p, idx) => {
      const angle = (idx / Math.max(1, profiles.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        profile: p,
        x: profiles.length === 1 ? cx : cx + Math.cos(angle) * radius * 1.35,
        y: profiles.length === 1 ? cy : cy + Math.sin(angle) * radius,
      };
    });
  }, [project.characters.profiles]);

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title="Character Database"
        subtitle="Manage character profiles, personal backgrounds, relationship networks, and independent knowledge tracking."
        actions={
          <PrimaryButton type="button" onClick={addCharacter}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Character</span>
          </PrimaryButton>
        }
      />

      {project.characters.profiles.length === 0 ? (
        <EmptyState
          title="No characters yet"
          description="Create your first character profile to assign dialogue blocks, track knowledge asymmetry, and map relationships."
          action={
            <PrimaryButton type="button" onClick={addCharacter}>
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Character</span>
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[260px_1fr]">
          {/* Character Roster + Relationship mini diagram */}
          <div className="flex flex-col gap-4">
            <div className="divide-y divide-[#f2b6c6]/10 overflow-hidden rounded-lg border border-[#f2b6c6]/14 bg-[#171418]">
              {project.characters.profiles.map((chr) => {
                const active = chr.id === selectedId;
                return (
                  <button
                    key={chr.id}
                    type="button"
                    onClick={() => setSelectedId(chr.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                      active ? 'bg-[#f2b6c6]/10' : 'hover:bg-[#1e1a20]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#f2b6c6]/20 font-display text-xs font-semibold text-[#171115]"
                        style={{ backgroundColor: chr.accentColor }}
                      >
                        {(chr.fullName || '?').slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#f5eff1]">{chr.fullName}</p>
                        <p className="truncate text-[11px] text-[#8a7f85]">{chr.role || 'Character'}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact SVG Relationship Diagram */}
            <div className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-4">
              <p className="mb-2 text-xs font-medium text-[#c9bec3]">Relationship Map</p>
              <svg viewBox="0 0 480 300" className="studio-grid-bg w-full rounded border border-[#f2b6c6]/10">
                {project.characters.relationships.map((rel) => {
                  const a = diagramNodes.find((n) => n.profile.id === rel.fromCharacterId);
                  const b = diagramNodes.find((n) => n.profile.id === rel.toCharacterId);
                  if (!a || !b) return null;
                  const mx = (a.x + b.x) / 2;
                  const my = (a.y + b.y) / 2;
                  const strokeColor =
                    rel.affinity >= 40 ? '#9fd4b6' : rel.affinity < 0 ? '#f28b96' : '#f2b6c6';
                  return (
                    <g key={rel.id}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={strokeColor}
                        strokeWidth={1.6}
                        strokeOpacity={0.65}
                      />
                      <rect
                        x={mx - 42}
                        y={my - 9}
                        width={84}
                        height={18}
                        rx={3}
                        fill="#171418"
                        stroke="rgba(242,182,198,0.18)"
                      />
                      <text
                        x={mx}
                        y={my}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="10"
                        fill="#d9ced3"
                        fontFamily="Manrope, sans-serif"
                      >
                        {rel.type.slice(0, 14)}
                      </text>
                    </g>
                  );
                })}
                {diagramNodes.map((n) => (
                  <g
                    key={n.profile.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(n.profile.id)}
                  >
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={22}
                      fill="#1e1a20"
                      stroke={n.profile.id === selectedId ? '#f2b6c6' : n.profile.accentColor}
                      strokeWidth={n.profile.id === selectedId ? 2.4 : 1.5}
                    />
                    <text
                      x={n.x}
                      y={n.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="11"
                      fontWeight="600"
                      fill="#f5eff1"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {(n.profile.nickname || n.profile.fullName).slice(0, 6)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Active Character Editor */}
          {selected && (
            <section className="flex flex-col gap-5 rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 text-xs text-[#9f9398]">
                    <span>{selected.role || 'Character'}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={selected.status} />
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#f5eff1]">
                    {selected.fullName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = project.characters.profiles.filter((c) => c.id !== selected.id);
                    onChange((prev) => ({
                      ...prev,
                      characters: {
                        profiles: remaining,
                        relationships: prev.characters.relationships.filter(
                          (r) => r.fromCharacterId !== selected.id && r.toCharacterId !== selected.id,
                        ),
                        knowledgeRecords: prev.characters.knowledgeRecords.filter(
                          (k) => k.characterId !== selected.id,
                        ),
                      },
                    }));
                    setSelectedId(remaining[0]?.id ?? null);
                  }}
                  aria-label={`Delete character ${selected.fullName}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#f28b96]/25 px-3 py-1.5 text-xs text-[#d48b95] hover:bg-[#f28b96]/12"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <LineTabs
                tabs={[
                  { id: 'basic', label: 'Basic Info' },
                  { id: 'background', label: 'Background' },
                  { id: 'knowledge', label: 'Knowledge Tracker', count: charKnowledge.length },
                  { id: 'relationships', label: 'Relationships', count: charRelationships.length },
                  { id: 'appearances', label: 'Appearances', count: appearances.length },
                ]}
                active={subTab}
                onChange={setSubTab}
              />

              {subTab === 'basic' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <FieldLabel htmlFor="ch-fullname">Full name</FieldLabel>
                      <TextInput
                        id="ch-fullname"
                        value={selected.fullName}
                        onChange={(e) => updateChar(selected.id, { fullName: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-nick">Nickname / alias</FieldLabel>
                      <TextInput
                        id="ch-nick"
                        value={selected.nickname}
                        onChange={(e) => updateChar(selected.id, { nickname: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-role">Role in the story</FieldLabel>
                      <TextInput
                        id="ch-role"
                        value={selected.role}
                        onChange={(e) => updateChar(selected.id, { role: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-age">Age</FieldLabel>
                      <TextInput
                        id="ch-age"
                        value={selected.age}
                        onChange={(e) => updateChar(selected.id, { age: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-gender">Gender</FieldLabel>
                      <TextInput
                        id="ch-gender"
                        value={selected.gender}
                        onChange={(e) => updateChar(selected.id, { gender: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-pronouns">Pronouns</FieldLabel>
                      <TextInput
                        id="ch-pronouns"
                        value={selected.pronouns}
                        onChange={(e) => updateChar(selected.id, { pronouns: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel htmlFor="ch-occ">Occupation</FieldLabel>
                      <TextInput
                        id="ch-occ"
                        value={selected.occupation}
                        onChange={(e) => updateChar(selected.id, { occupation: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-color">Dialogue color</FieldLabel>
                      <div className="flex items-center gap-2">
                        <input
                          id="ch-color"
                          type="color"
                          value={selected.accentColor}
                          onChange={(e) => updateChar(selected.id, { accentColor: e.target.value })}
                          className="h-9 w-12 cursor-pointer rounded border border-[#f2b6c6]/20 bg-[#141115]"
                        />
                        <span className="font-mono text-xs text-[#b8adb2]">{selected.accentColor}</span>
                      </div>
                    </div>
                  </div>

                  <StatusSelector
                    value={selected.status}
                    onChange={(next: InfoStatus) => updateChar(selected.id, { status: next })}
                  />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="ch-app">Appearance</FieldLabel>
                      <TextArea
                        id="ch-app"
                        rows={3}
                        value={selected.appearance}
                        onChange={(e) => updateChar(selected.id, { appearance: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="ch-pers">Personality</FieldLabel>
                      <TextArea
                        id="ch-pers"
                        rows={3}
                        value={selected.personality}
                        onChange={(e) => updateChar(selected.id, { personality: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="border-t border-[#f2b6c6]/10 pt-4">
                    <FieldLabel htmlFor="ch-expr" hint="Used in Script Editor dropdowns">
                      Sprite expressions
                    </FieldLabel>
                    <div className="flex gap-2">
                      <TextInput
                        id="ch-expr"
                        placeholder="Add expression (e.g., Blushing, Determined)"
                        value={exprInput}
                        onChange={(e) => setExprInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const clean = exprInput.trim();
                            if (clean && !selected.expressions.includes(clean)) {
                              updateChar(selected.id, {
                                expressions: [...selected.expressions, clean],
                              });
                            }
                            setExprInput('');
                          }
                        }}
                      />
                      <SecondaryButton
                        type="button"
                        onClick={() => {
                          const clean = exprInput.trim();
                          if (clean && !selected.expressions.includes(clean)) {
                            updateChar(selected.id, {
                              expressions: [...selected.expressions, clean],
                            });
                          }
                          setExprInput('');
                        }}
                      >
                        Add
                      </SecondaryButton>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#d9ced3]">
                      {selected.expressions.map((ex) => (
                        <span key={ex} className="inline-flex items-center gap-1.5 border-b border-[#f2b6c6]/25 pb-0.5">
                          <span>{ex}</span>
                          <button
                            type="button"
                            aria-label={`Remove expression ${ex}`}
                            onClick={() =>
                              updateChar(selected.id, {
                                expressions: selected.expressions.filter((e) => e !== ex),
                              })
                            }
                            className="cursor-pointer text-[#8a7f85] hover:text-[#f28b96]"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'background' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(
                    [
                      ['family', 'Family'],
                      ['education', 'Education'],
                      ['residence', 'Residence'],
                      ['personalHistory', 'Personal history'],
                      ['motivations', 'Motivations'],
                      ['goals', 'Goals'],
                      ['fears', 'Fears'],
                      ['secrets', 'Secrets'],
                    ] as Array<[keyof CharacterProfile['background'], string]>
                  ).map(([key, label]) => (
                    <div key={key}>
                      <FieldLabel htmlFor={`bg-${key}`}>{label}</FieldLabel>
                      <TextArea
                        id={`bg-${key}`}
                        rows={3}
                        value={selected.background[key]}
                        onChange={(e) =>
                          updateChar(selected.id, {
                            background: { ...selected.background, [key]: e.target.value },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {subTab === 'knowledge' && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="max-w-xl text-xs leading-relaxed text-[#a89da2]">
                      Track independently what {selected.fullName} knows, doesn’t know, believes, and misunderstands—plus when they discover the truth.
                    </p>
                    <SecondaryButton type="button" onClick={addKnowledgeRecord}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Knowledge Record</span>
                    </SecondaryButton>
                  </div>

                  {charKnowledge.length === 0 ? (
                    <p className="rounded-md border border-dashed border-[#f2b6c6]/18 py-8 text-center text-xs text-[#8a7f85]">
                      No knowledge records yet for this character.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#f2b6c6]/12 rounded-md border border-[#f2b6c6]/12 bg-[#141115]">
                      {charKnowledge.map((rec) => (
                        <div key={rec.id} className="flex flex-col gap-3 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <TextInput
                              value={rec.subject}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  characters: {
                                    ...prev.characters,
                                    knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                      k.id === rec.id ? { ...k, subject: e.target.value } : k,
                                    ),
                                  },
                                }))
                              }
                              className="font-medium"
                            />
                            <button
                              type="button"
                              aria-label="Delete knowledge record"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  characters: {
                                    ...prev.characters,
                                    knowledgeRecords: prev.characters.knowledgeRecords.filter(
                                      (k) => k.id !== rec.id,
                                    ),
                                  },
                                }))
                              }
                              className="cursor-pointer rounded p-2 text-[#8a7f85] hover:text-[#f28b96]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <FieldLabel>What they know</FieldLabel>
                              <TextArea
                                rows={2}
                                value={rec.knows}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id ? { ...k, knows: e.target.value } : k,
                                      ),
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div>
                              <FieldLabel>What they don’t know</FieldLabel>
                              <TextArea
                                rows={2}
                                value={rec.doesNotKnow}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id ? { ...k, doesNotKnow: e.target.value } : k,
                                      ),
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div>
                              <FieldLabel>What they believe to be true</FieldLabel>
                              <TextArea
                                rows={2}
                                value={rec.believes}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id ? { ...k, believes: e.target.value } : k,
                                      ),
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div>
                              <FieldLabel>What they misunderstand</FieldLabel>
                              <TextArea
                                rows={2}
                                value={rec.misunderstands}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id ? { ...k, misunderstands: e.target.value } : k,
                                      ),
                                    },
                                  }))
                                }
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div>
                              <FieldLabel>Reveal / Discovery scene</FieldLabel>
                              <SelectInput
                                value={rec.discoveredInSceneId ?? ''}
                                onChange={(e) => {
                                  const scId = e.target.value || undefined;
                                  const ch = project.chapters.find((c) =>
                                    c.scenes.some((s) => s.id === scId),
                                  );
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id
                                          ? {
                                              ...k,
                                              discoveredInSceneId: scId,
                                              discoveredInChapterId: ch?.id,
                                            }
                                          : k,
                                      ),
                                    },
                                  }));
                                }}
                              >
                                <option value="">Not yet revealed</option>
                                {project.chapters.map((ch) => (
                                  <optgroup key={ch.id} label={`Chapter ${ch.number}: ${ch.title}`}>
                                    {ch.scenes.map((sc) => (
                                      <option key={sc.id} value={sc.id}>
                                        {sc.title}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </SelectInput>
                            </div>
                            <div>
                              <FieldLabel>When and how discovered</FieldLabel>
                              <TextInput
                                value={rec.howDiscovered}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      knowledgeRecords: prev.characters.knowledgeRecords.map((k) =>
                                        k.id === rec.id ? { ...k, howDiscovered: e.target.value } : k,
                                      ),
                                    },
                                  }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {subTab === 'relationships' && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#a89da2]">
                      Connections shown in the Relationship Map on the left.
                    </p>
                    <SecondaryButton
                      type="button"
                      disabled={project.characters.profiles.length < 2}
                      onClick={addRelationship}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Relationship</span>
                    </SecondaryButton>
                  </div>
                  {charRelationships.length === 0 ? (
                    <p className="rounded-md border border-dashed border-[#f2b6c6]/18 py-8 text-center text-xs text-[#8a7f85]">
                      {project.characters.profiles.length < 2
                        ? 'Add a second character to define relationships.'
                        : 'No relationships recorded for this character yet.'}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {charRelationships.map((rel) => {
                        const otherId =
                          rel.fromCharacterId === selected.id
                            ? rel.toCharacterId
                            : rel.fromCharacterId;
                        const other = project.characters.profiles.find((c) => c.id === otherId);
                        return (
                          <div
                            key={rel.id}
                            className="flex flex-col gap-3 rounded-md border border-[#f2b6c6]/12 bg-[#141115] p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-display text-sm font-medium text-[#f5eff1]">
                                {selected.fullName} → {other?.fullName ?? 'Unknown'}
                              </span>
                              <button
                                type="button"
                                aria-label="Delete relationship"
                                onClick={() =>
                                  onChange((prev) => ({
                                    ...prev,
                                    characters: {
                                      ...prev.characters,
                                      relationships: prev.characters.relationships.filter(
                                        (r) => r.id !== rel.id,
                                      ),
                                    },
                                  }))
                                }
                                className="cursor-pointer text-[#8a7f85] hover:text-[#f28b96]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <div>
                                <FieldLabel>Type</FieldLabel>
                                <TextInput
                                  value={rel.type}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      characters: {
                                        ...prev.characters,
                                        relationships: prev.characters.relationships.map((r) =>
                                          r.id === rel.id ? { ...r, type: e.target.value } : r,
                                        ),
                                      },
                                    }))
                                  }
                                />
                              </div>
                              <div>
                                <FieldLabel>Current status</FieldLabel>
                                <TextInput
                                  value={rel.currentStatus}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      characters: {
                                        ...prev.characters,
                                        relationships: prev.characters.relationships.map((r) =>
                                          r.id === rel.id
                                            ? { ...r, currentStatus: e.target.value }
                                            : r,
                                        ),
                                      },
                                    }))
                                  }
                                />
                              </div>
                              <div>
                                <FieldLabel hint={`${rel.affinity}`}>Affinity (-100 to 100)</FieldLabel>
                                <input
                                  type="range"
                                  min={-100}
                                  max={100}
                                  value={rel.affinity}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      characters: {
                                        ...prev.characters,
                                        relationships: prev.characters.relationships.map((r) =>
                                          r.id === rel.id
                                            ? { ...r, affinity: Number(e.target.value) }
                                            : r,
                                        ),
                                      },
                                    }))
                                  }
                                  className="mt-2 w-full accent-[#f2b6c6]"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div>
                                <FieldLabel>Shared history</FieldLabel>
                                <TextArea
                                  rows={2}
                                  value={rel.sharedHistory}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      characters: {
                                        ...prev.characters,
                                        relationships: prev.characters.relationships.map((r) =>
                                          r.id === rel.id
                                            ? { ...r, sharedHistory: e.target.value }
                                            : r,
                                        ),
                                      },
                                    }))
                                  }
                                />
                              </div>
                              <div>
                                <FieldLabel>Conflicts &amp; development</FieldLabel>
                                <TextArea
                                  rows={2}
                                  value={rel.conflicts}
                                  onChange={(e) =>
                                    onChange((prev) => ({
                                      ...prev,
                                      characters: {
                                        ...prev.characters,
                                        relationships: prev.characters.relationships.map((r) =>
                                          r.id === rel.id ? { ...r, conflicts: e.target.value } : r,
                                        ),
                                      },
                                    }))
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {subTab === 'appearances' && (
                <div className="flex flex-col gap-3">
                  <p className="text-xs text-[#a89da2]">
                    Automatically tracked from dialogue, sprite, and event blocks across your script.
                  </p>
                  {appearances.length === 0 ? (
                    <p className="rounded-md border border-dashed border-[#f2b6c6]/18 py-8 text-center text-xs text-[#8a7f85]">
                      {selected.fullName} doesn’t appear in any script blocks yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#f2b6c6]/10 rounded-md border border-[#f2b6c6]/12 bg-[#141115]">
                      {appearances.map((app) => (
                        <div
                          key={app.sceneId}
                          className="flex items-center justify-between gap-4 px-4 py-3 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#f5eff1]">
                              Ch {app.chapterNumber}: {app.sceneTitle}
                            </p>
                            <p className="text-[#8a7f85]">{app.chapterTitle}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono tabular-nums text-[#b8adb2]">
                              {app.lines} block{app.lines > 1 ? 's' : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenScene(app.chapterId, app.sceneId)}
                              className="cursor-pointer text-[#f2b6c6] hover:underline"
                            >
                              Open scene →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
