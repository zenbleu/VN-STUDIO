import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type {
  ImportanceLevel,
  InfoStatus,
  StoryBibleCategory,
  StoryBibleEntry,
  VNProject,
} from '../../types/project';
import { createId } from '../../utils/id';
import {
  EmptyState,
  FieldLabel,
  ModuleHeader,
  PrimaryButton,
  SelectInput,
  StatusSelector,
  StatusText,
  TextArea,
  TextInput,
} from '../ui/Primitives';

const BIBLE_CATEGORIES: StoryBibleCategory[] = [
  'Story rules',
  'Main plot',
  'Subplots',
  'Themes and motifs',
  'Important events',
  'Historical timeline',
  'Secrets and mysteries',
  'Established facts',
  'Unresolved questions',
  'Continuity restrictions',
];

export function StoryBibleView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(project.storyBible[0]?.id ?? null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.storyBible.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q && !`${item.title} ${item.code} ${item.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [project.storyBible, categoryFilter, statusFilter, query]);

  const selected = project.storyBible.find((e) => e.id === selectedId) ?? null;

  const addEntry = () => {
    const nextNum = String(project.storyBible.length + 1).padStart(3, '0');
    const entry: StoryBibleEntry = {
      id: createId('sb'),
      code: `Story Fact #${nextNum}`,
      title: 'New canon record',
      category: categoryFilter !== 'all' ? (categoryFilter as StoryBibleCategory) : 'Established facts',
      status: 'proposed',
      importance: 'medium',
      description: '',
      knownByCharacterIds: [],
      unknownByCharacterIds: [],
      relatedCharacterIds: [],
      notes: '',
    };
    onChange((prev) => ({
      ...prev,
      storyBible: [entry, ...prev.storyBible],
    }));
    setSelectedId(entry.id);
  };

  const updateEntry = (id: string, patch: Partial<StoryBibleEntry>) => {
    onChange((prev) => ({
      ...prev,
      storyBible: prev.storyBible.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const toggleCharacterInList = (
    entry: StoryBibleEntry,
    field: 'knownByCharacterIds' | 'unknownByCharacterIds',
    charId: string,
  ) => {
    const current = entry[field];
    const next = current.includes(charId)
      ? current.filter((id) => id !== charId)
      : [...current, charId];
    const otherField = field === 'knownByCharacterIds' ? 'unknownByCharacterIds' : 'knownByCharacterIds';
    updateEntry(entry.id, {
      [field]: next,
      [otherField]: entry[otherField].filter((id) => id !== charId),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title="Story Bible"
        subtitle="Organized canon records for facts, rules, subplots, secrets, and who knows what—without a sprawling wall of prose."
        actions={
          <PrimaryButton type="button" onClick={addEntry}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Record</span>
          </PrimaryButton>
        }
      />

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7f85]" />
          <TextInput
            placeholder="Search story facts, secrets, or codes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-56">
          <SelectInput
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {BIBLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </SelectInput>
        </div>
        <div className="w-40">
          <SelectInput
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="proposed">Proposed</option>
            <option value="unresolved">Unresolved</option>
          </SelectInput>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
        {/* List */}
        <div>
          {filtered.length === 0 ? (
            <EmptyState
              title="No matching records"
              description="Add a story rule, secret, established fact, or continuity note to keep long-running storylines consistent."
              action={
                <PrimaryButton type="button" onClick={addEntry}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add First Record</span>
                </PrimaryButton>
              }
            />
          ) : (
            <div className="divide-y divide-[#f2b6c6]/10 overflow-hidden rounded-lg border border-[#f2b6c6]/14 bg-[#171418]">
              {filtered.map((item) => {
                const active = item.id === selectedId;
                const knownNames = item.knownByCharacterIds
                  .map((id) => project.characters.profiles.find((c) => c.id === id)?.nickname || project.characters.profiles.find((c) => c.id === id)?.fullName)
                  .filter(Boolean);
                const unknownNames = item.unknownByCharacterIds
                  .map((id) => project.characters.profiles.find((c) => c.id === id)?.nickname || project.characters.profiles.find((c) => c.id === id)?.fullName)
                  .filter(Boolean);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`block w-full cursor-pointer px-5 py-4 text-left transition-colors ${
                      active ? 'bg-[#f2b6c6]/8' : 'hover:bg-[#1e1a20]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#9f9398]">
                        <span className="font-mono text-[#f2b6c6]">{item.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{item.importance} importance</span>
                      </div>
                      <StatusText status={item.status} />
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-medium text-[#f5eff1]">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#b8adb2]">
                        {item.description}
                      </p>
                    )}
                    {(knownNames.length > 0 || unknownNames.length > 0) && (
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9f9398]">
                        {knownNames.length > 0 && (
                          <span>
                            Known by: <span className="text-[#9fd4b6]">{knownNames.join(', ')}</span>
                          </span>
                        )}
                        {unknownNames.length > 0 && (
                          <span>
                            Unknown by: <span className="text-[#f2a8b8]">{unknownNames.join(', ')}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Inspector */}
        <aside className="flex flex-col gap-4 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
          {!selected ? (
            <p className="py-10 text-center text-xs text-[#8a7f85]">
              Select a Story Bible record to edit details and character knowledge links.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-[#f2b6c6]/12 pb-3">
                <span className="font-mono text-xs text-[#f2b6c6]">{selected.code}</span>
                <button
                  type="button"
                  aria-label={`Delete ${selected.title}`}
                  onClick={() => {
                    onChange((prev) => ({
                      ...prev,
                      storyBible: prev.storyBible.filter((e) => e.id !== selected.id),
                    }));
                    setSelectedId(null);
                  }}
                  className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div>
                <FieldLabel htmlFor="sb-title">Subject / Title</FieldLabel>
                <TextInput
                  id="sb-title"
                  value={selected.title}
                  onChange={(e) => updateEntry(selected.id, { title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="sb-cat">Category</FieldLabel>
                  <SelectInput
                    id="sb-cat"
                    value={selected.category}
                    onChange={(e) =>
                      updateEntry(selected.id, { category: e.target.value as StoryBibleCategory })
                    }
                  >
                    {BIBLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div>
                  <FieldLabel htmlFor="sb-imp">Importance</FieldLabel>
                  <SelectInput
                    id="sb-imp"
                    value={selected.importance}
                    onChange={(e) =>
                      updateEntry(selected.id, { importance: e.target.value as ImportanceLevel })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </SelectInput>
                </div>
              </div>

              <StatusSelector
                value={selected.status}
                onChange={(next: InfoStatus) => updateEntry(selected.id, { status: next })}
              />

              <div>
                <FieldLabel htmlFor="sb-desc">Fact / Description</FieldLabel>
                <TextArea
                  id="sb-desc"
                  rows={4}
                  value={selected.description}
                  onChange={(e) => updateEntry(selected.id, { description: e.target.value })}
                />
              </div>

              <div>
                <FieldLabel htmlFor="sb-scene">Related event / scene</FieldLabel>
                <SelectInput
                  id="sb-scene"
                  value={selected.relatedSceneId ?? ''}
                  onChange={(e) => {
                    const sceneId = e.target.value || undefined;
                    const ch = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId));
                    updateEntry(selected.id, { relatedSceneId: sceneId, relatedChapterId: ch?.id });
                  }}
                >
                  <option value="">None linked</option>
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

              {project.characters.profiles.length > 0 && (
                <div className="border-t border-[#f2b6c6]/12 pt-3">
                  <p className="mb-2 text-xs font-medium text-[#c9bec3]">Known by characters</p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.characters.profiles.map((c) => {
                      const active = selected.knownByCharacterIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCharacterInList(selected, 'knownByCharacterIds', c.id)}
                          className={`cursor-pointer rounded border px-2 py-1 text-xs transition-colors ${
                            active
                              ? 'border-[#9fd4b6]/60 bg-[#9fd4b6]/12 text-[#9fd4b6]'
                              : 'border-[#f2b6c6]/14 text-[#8a7f85] hover:text-[#f5eff1]'
                          }`}
                        >
                          {c.nickname || c.fullName}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mb-2 mt-3 text-xs font-medium text-[#c9bec3]">Unknown by characters</p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.characters.profiles.map((c) => {
                      const active = selected.unknownByCharacterIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCharacterInList(selected, 'unknownByCharacterIds', c.id)}
                          className={`cursor-pointer rounded border px-2 py-1 text-xs transition-colors ${
                            active
                              ? 'border-[#f2a8b8]/60 bg-[#f2a8b8]/12 text-[#f2a8b8]'
                              : 'border-[#f2b6c6]/14 text-[#8a7f85] hover:text-[#f5eff1]'
                          }`}
                        >
                          {c.nickname || c.fullName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <FieldLabel htmlFor="sb-notes">Developer notes</FieldLabel>
                <TextArea
                  id="sb-notes"
                  rows={2}
                  value={selected.notes}
                  onChange={(e) => updateEntry(selected.id, { notes: e.target.value })}
                />
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
