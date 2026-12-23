import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { InfoStatus, VNProject, WorldCategory, WorldEntry } from '../../types/project';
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

const WORLD_CATEGORIES: WorldCategory[] = [
  'Locations and places',
  'Buildings and establishments',
  'Schools and universities',
  'Companies and organizations',
  'Governments and institutions',
  'Communities',
  'Historical events',
  'Cultural practices',
  'Rules and systems',
];

export function WorldbuildingView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(project.worldbuilding[0]?.id ?? null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.worldbuilding.filter((w) => {
      if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
      if (q && !`${w.name} ${w.locationType} ${w.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [project.worldbuilding, categoryFilter, query]);

  const selected = project.worldbuilding.find((w) => w.id === selectedId) ?? null;

  const addEntry = () => {
    const entry: WorldEntry = {
      id: createId('loc'),
      name: 'New Location or Organization',
      category:
        categoryFilter !== 'all' ? (categoryFilter as WorldCategory) : 'Locations and places',
      locationType: '',
      addressOrPosition: '',
      description: '',
      associatedCharacterIds: [],
      relatedSceneIds: [],
      importantInfo: '',
      status: 'proposed',
      notes: '',
    };
    onChange((prev) => ({ ...prev, worldbuilding: [entry, ...prev.worldbuilding] }));
    setSelectedId(entry.id);
  };

  const updateEntry = (id: string, patch: Partial<WorldEntry>) => {
    onChange((prev) => ({
      ...prev,
      worldbuilding: prev.worldbuilding.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title="Worldbuilding Database"
        subtitle="Profile every café, university, organization, cultural practice, and setting rule in your story world."
        actions={
          <PrimaryButton type="button" onClick={addEntry}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Entry</span>
          </PrimaryButton>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a7f85]" />
          <TextInput
            placeholder="Search locations, schools, organizations…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-60">
          <SelectInput
            aria-label="Filter worldbuilding category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {WORLD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </SelectInput>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No worldbuilding entries"
          description="Create profiles for locations, institutions, historical events, or world rules to reference across scenes."
          action={
            <PrimaryButton type="button" onClick={addEntry}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Entry</span>
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((entry) => {
              const active = entry.id === selectedId;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex cursor-pointer flex-col justify-between rounded-lg border p-5 text-left transition-colors ${
                    active
                      ? 'border-[#f2b6c6]/60 bg-[#231b22]'
                      : 'border-[#f2b6c6]/14 bg-[#171418] hover:border-[#f2b6c6]/35'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-[#f2b6c6]">{entry.category}</span>
                      <StatusText status={entry.status} />
                    </div>
                    <h3 className="mt-2 font-display text-base font-medium text-[#f5eff1]">
                      {entry.name}
                    </h3>
                    {entry.locationType && (
                      <p className="mt-0.5 text-xs text-[#8a7f85]">{entry.locationType}</p>
                    )}
                    {entry.description && (
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#b8adb2]">
                        {entry.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-[11px] text-[#8a7f85]">
                    <span>{entry.associatedCharacterIds.length} linked characters</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.relatedSceneIds.length} scenes</span>
                  </div>
                </button>
              );
            })}
          </div>

          <aside className="flex flex-col gap-4 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
            {!selected ? (
              <p className="py-8 text-center text-xs text-[#8a7f85]">Select an entry to edit.</p>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[#f2b6c6]/12 pb-3">
                  <span className="text-xs font-medium text-[#f2b6c6]">Profile Inspector</span>
                  <button
                    type="button"
                    aria-label={`Delete ${selected.name}`}
                    onClick={() => {
                      onChange((prev) => ({
                        ...prev,
                        worldbuilding: prev.worldbuilding.filter((w) => w.id !== selected.id),
                      }));
                      setSelectedId(null);
                    }}
                    className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div>
                  <FieldLabel htmlFor="wb-name">Name</FieldLabel>
                  <TextInput
                    id="wb-name"
                    value={selected.name}
                    onChange={(e) => updateEntry(selected.id, { name: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="wb-cat">Category</FieldLabel>
                  <SelectInput
                    id="wb-cat"
                    value={selected.category}
                    onChange={(e) =>
                      updateEntry(selected.id, { category: e.target.value as WorldCategory })
                    }
                  >
                    {WORLD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div>
                  <FieldLabel htmlFor="wb-type">Location / entry type</FieldLabel>
                  <TextInput
                    id="wb-type"
                    placeholder="e.g., Neighborhood Coffee Shop"
                    value={selected.locationType}
                    onChange={(e) => updateEntry(selected.id, { locationType: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="wb-addr">Address or geographical position</FieldLabel>
                  <TextInput
                    id="wb-addr"
                    value={selected.addressOrPosition}
                    onChange={(e) => updateEntry(selected.id, { addressOrPosition: e.target.value })}
                  />
                </div>
                <StatusSelector
                  value={selected.status}
                  onChange={(next: InfoStatus) => updateEntry(selected.id, { status: next })}
                />
                <div>
                  <FieldLabel htmlFor="wb-desc">Description</FieldLabel>
                  <TextArea
                    id="wb-desc"
                    rows={3}
                    value={selected.description}
                    onChange={(e) => updateEntry(selected.id, { description: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="wb-info">Important information</FieldLabel>
                  <TextArea
                    id="wb-info"
                    rows={2}
                    value={selected.importantInfo}
                    onChange={(e) => updateEntry(selected.id, { importantInfo: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="wb-first">First appearance scene</FieldLabel>
                  <SelectInput
                    id="wb-first"
                    value={selected.firstAppearanceSceneId ?? ''}
                    onChange={(e) =>
                      updateEntry(selected.id, {
                        firstAppearanceSceneId: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">Not assigned</option>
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
                  <div>
                    <FieldLabel>Associated characters</FieldLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {project.characters.profiles.map((c) => {
                        const active = selected.associatedCharacterIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              updateEntry(selected.id, {
                                associatedCharacterIds: active
                                  ? selected.associatedCharacterIds.filter((id) => id !== c.id)
                                  : [...selected.associatedCharacterIds, c.id],
                              })
                            }
                            className={`cursor-pointer rounded border px-2 py-1 text-xs transition-colors ${
                              active
                                ? 'border-[#f2b6c6]/60 bg-[#f2b6c6]/12 text-[#f8cfd9]'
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
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
