import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Star, Trash2 } from 'lucide-react';
import type { InfoStatus, TimelineEvent, VNProject } from '../../types/project';
import { createId } from '../../utils/id';
import {
  EmptyState,
  FieldLabel,
  LineTabs,
  ModuleHeader,
  PrimaryButton,
  SelectInput,
  StatusSelector,
  StatusText,
  TextArea,
  TextInput,
} from '../ui/Primitives';

export function TimelineView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [eraFilter, setEraFilter] = useState<'all' | 'past' | 'present' | 'future'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(project.timeline[0]?.id ?? null);

  const sortedEvents = useMemo(() => {
    return [...project.timeline]
      .filter((e) => (eraFilter === 'all' ? true : e.era === eraFilter))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [project.timeline, eraFilter]);

  const selected = project.timeline.find((e) => e.id === selectedId) ?? null;

  const addEvent = () => {
    const nextOrder =
      project.timeline.length > 0
        ? Math.max(...project.timeline.map((t) => t.sortOrder)) + 1
        : 1;
    const evt: TimelineEvent = {
      id: createId('tl'),
      storyDate: 'Date TBD',
      sortOrder: nextOrder,
      era: eraFilter === 'all' ? 'present' : eraFilter,
      title: 'New Story Event',
      description: '',
      consequences: '',
      characterIds: [],
      status: 'proposed',
      important: false,
    };
    onChange((prev) => ({ ...prev, timeline: [...prev.timeline, evt] }));
    setSelectedId(evt.id);
  };

  const updateEvent = (id: string, patch: Partial<TimelineEvent>) => {
    onChange((prev) => ({
      ...prev,
      timeline: prev.timeline.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const moveEvent = (id: string, dir: -1 | 1) => {
    const ordered = [...project.timeline].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = ordered.findIndex((e) => e.id === id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
    const copy = [...ordered];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    const reindexed = copy.map((ev, i) => ({ ...ev, sortOrder: i + 1 }));
    onChange((prev) => ({ ...prev, timeline: reindexed }));
  };

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title="Timeline & Event Tracker"
        subtitle="Track story events in true chronological order, independent of the sequence readers experience them."
        actions={
          <PrimaryButton type="button" onClick={addEvent}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Event</span>
          </PrimaryButton>
        }
      />

      <LineTabs
        tabs={[
          { id: 'all', label: 'All Eras', count: project.timeline.length },
          { id: 'past', label: 'Past', count: project.timeline.filter((e) => e.era === 'past').length },
          { id: 'present', label: 'Present', count: project.timeline.filter((e) => e.era === 'present').length },
          { id: 'future', label: 'Future / Planned', count: project.timeline.filter((e) => e.era === 'future').length },
        ]}
        active={eraFilter}
        onChange={setEraFilter}
      />

      {sortedEvents.length === 0 ? (
        <EmptyState
          title="No timeline events in this view"
          description="Record key past, present, and future events with story dates, chapter links, and consequences."
          action={
            <PrimaryButton type="button" onClick={addEvent}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Event</span>
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
          <div className="overflow-hidden rounded-lg border border-[#f2b6c6]/14 bg-[#171418]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-[#f2b6c6]/12 text-[#8a7f85]">
                <tr>
                  <th className="px-4 py-3 font-medium">Story Date</th>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Chapter</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Era</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2b6c6]/10">
                {sortedEvents.map((ev) => {
                  const active = ev.id === selectedId;
                  const ch = project.chapters.find((c) => c.id === ev.chapterId);
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedId(ev.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#f2b6c6]/8' : 'hover:bg-[#1e1a20]'
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono tabular-nums text-[#f2b6c6]">
                        {ev.storyDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 font-medium text-[#f5eff1]">
                          {ev.important && <Star className="h-3 w-3 shrink-0 text-[#e6c88a]" />}
                          <span>{ev.title}</span>
                        </div>
                        {ev.consequences && (
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#8a7f85]">
                            → {ev.consequences}
                          </p>
                        )}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 text-[#b8adb2] sm:table-cell">
                        {ch ? `Ch ${ch.number}` : 'Unlinked'}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 capitalize text-[#a89da2] md:table-cell">
                        {ev.era}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusText status={ev.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div
                          className="inline-flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            aria-label={`Move ${ev.title} earlier`}
                            onClick={() => moveEvent(ev.id, -1)}
                            className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${ev.title} later`}
                            onClick={() => moveEvent(ev.id, 1)}
                            className="cursor-pointer rounded p-1 text-[#8a7f85] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <aside className="flex flex-col gap-4 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
            {!selected ? (
              <p className="py-8 text-center text-xs text-[#8a7f85]">Select an event to edit.</p>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[#f2b6c6]/12 pb-3">
                  <span className="text-xs font-medium text-[#f2b6c6]">Event Details</span>
                  <button
                    type="button"
                    aria-label={`Delete event ${selected.title}`}
                    onClick={() => {
                      onChange((prev) => ({
                        ...prev,
                        timeline: prev.timeline.filter((t) => t.id !== selected.id),
                      }));
                      setSelectedId(null);
                    }}
                    className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="tl-date">Story date</FieldLabel>
                    <TextInput
                      id="tl-date"
                      value={selected.storyDate}
                      onChange={(e) => updateEvent(selected.id, { storyDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="tl-era">Era</FieldLabel>
                    <SelectInput
                      id="tl-era"
                      value={selected.era}
                      onChange={(e) =>
                        updateEvent(selected.id, { era: e.target.value as TimelineEvent['era'] })
                      }
                    >
                      <option value="past">Past</option>
                      <option value="present">Present</option>
                      <option value="future">Future</option>
                    </SelectInput>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="tl-title">Event title</FieldLabel>
                  <TextInput
                    id="tl-title"
                    value={selected.title}
                    onChange={(e) => updateEvent(selected.id, { title: e.target.value })}
                  />
                </div>

                <StatusSelector
                  value={selected.status}
                  onChange={(next: InfoStatus) => updateEvent(selected.id, { status: next })}
                />

                <div>
                  <FieldLabel htmlFor="tl-ch">Chapter appearance</FieldLabel>
                  <SelectInput
                    id="tl-ch"
                    value={selected.chapterId ?? ''}
                    onChange={(e) =>
                      updateEvent(selected.id, { chapterId: e.target.value || undefined })
                    }
                  >
                    <option value="">Not yet placed in script</option>
                    {project.chapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Chapter {ch.number}: {ch.title}
                      </option>
                    ))}
                  </SelectInput>
                </div>

                <div>
                  <FieldLabel htmlFor="tl-desc">What happened</FieldLabel>
                  <TextArea
                    id="tl-desc"
                    rows={3}
                    value={selected.description}
                    onChange={(e) => updateEvent(selected.id, { description: e.target.value })}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="tl-cons">Consequences</FieldLabel>
                  <TextArea
                    id="tl-cons"
                    rows={2}
                    value={selected.consequences}
                    onChange={(e) => updateEvent(selected.id, { consequences: e.target.value })}
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#f5eff1]">
                  <input
                    type="checkbox"
                    checked={selected.important}
                    onChange={(e) => updateEvent(selected.id, { important: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#f2b6c6]"
                  />
                  <span>Mark as major plot event</span>
                </label>

                {project.characters.profiles.length > 0 && (
                  <div>
                    <FieldLabel>Characters involved</FieldLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {project.characters.profiles.map((c) => {
                        const active = selected.characterIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              updateEvent(selected.id, {
                                characterIds: active
                                  ? selected.characterIds.filter((id) => id !== c.id)
                                  : [...selected.characterIds, c.id],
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
