import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { InfoStatus, StoryFormat, VNProject } from '../../types/project';
import { createId } from '../../utils/id';
import {
  FieldLabel,
  ModuleHeader,
  SecondaryButton,
  SelectInput,
  StatusSelector,
  StatusText,
  TextArea,
  TextInput,
} from '../ui/Primitives';

const PREMISE_FIELDS: Array<{
  key: keyof VNProject['foundation']['premise'];
  label: string;
  purpose: string;
  placeholder: string;
}> = [
  {
    key: 'whatHappened',
    label: 'What happened?',
    purpose: 'The initial situation or inciting incident',
    placeholder: 'Describe the moment that sets your visual novel in motion…',
  },
  {
    key: 'whoIsInvolved',
    label: 'Who is involved?',
    purpose: 'Main characters and key perspectives',
    placeholder: 'List the protagonists, rivals, or allies driving the story…',
  },
  {
    key: 'whatTheyWant',
    label: 'What do they want?',
    purpose: 'Motivations and immediate goals',
    placeholder: 'What are the characters chasing or trying to protect?',
  },
  {
    key: 'mainConflict',
    label: 'Main conflict',
    purpose: 'What prevents them from achieving it?',
    placeholder: 'Describe the obstacle, tension, or competing secret…',
  },
  {
    key: 'stakes',
    label: 'Stakes',
    purpose: 'What happens if they fail?',
    placeholder: 'Emotional, relational, or external consequences of failure…',
  },
  {
    key: 'possibleResolution',
    label: 'Possible resolution',
    purpose: 'How the conflict might conclude',
    placeholder: 'Outline potential endings or turning points (these can stay open)…',
  },
];

export function FoundationView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [themeInput, setThemeInput] = useState('');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaNote, setIdeaNote] = useState('');
  const [ideaStatus, setIdeaStatus] = useState<InfoStatus>('unresolved');

  const updateFoundation = (patch: Partial<VNProject['foundation']>) => {
    onChange((prev) => ({
      ...prev,
      foundation: { ...prev.foundation, ...patch },
    }));
  };

  const addTheme = () => {
    const clean = themeInput.trim();
    if (!clean) return;
    if (!project.foundation.themes.includes(clean)) {
      updateFoundation({ themes: [...project.foundation.themes, clean] });
    }
    setThemeInput('');
  };

  const removeTheme = (theme: string) => {
    updateFoundation({ themes: project.foundation.themes.filter((t) => t !== theme) });
  };

  const addIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) return;
    updateFoundation({
      unresolvedIdeas: [
        ...project.foundation.unresolvedIdeas,
        {
          id: createId('idea'),
          title: ideaTitle.trim(),
          note: ideaNote.trim(),
          status: ideaStatus,
        },
      ],
    });
    setIdeaTitle('');
    setIdeaNote('');
    setIdeaStatus('unresolved');
  };

  const filledCount = Object.values(project.foundation.premise).filter((v) => v.trim().length > 0).length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <ModuleHeader
        title="Story Foundation"
        subtitle="Shape your core idea using structured prompts instead of a long story document. Unfinished questions can wait until you're ready."
        actions={
          <span className="font-mono text-xs tabular-nums text-[#b8adb2]">
            {filledCount} / 6 premise fields complete
          </span>
        }
      />

      {/* Project information */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <h2 className="font-display text-base font-semibold text-[#f5eff1]">Project Information</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <FieldLabel htmlFor="sf-title">Story title</FieldLabel>
            <TextInput
              id="sf-title"
              value={project.metadata.title}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  metadata: { ...prev.metadata, title: e.target.value },
                }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="sf-alt-title">Alternative title</FieldLabel>
            <TextInput
              id="sf-alt-title"
              placeholder="Working title or subtitle"
              value={project.foundation.alternativeTitle}
              onChange={(e) => updateFoundation({ alternativeTitle: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sf-genre">Genre</FieldLabel>
            <TextInput
              id="sf-genre"
              placeholder="e.g., Contemporary Drama, Sci-Fi, Mystery"
              value={project.foundation.genre}
              onChange={(e) => updateFoundation({ genre: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sf-subgenre">Subgenre</FieldLabel>
            <TextInput
              id="sf-subgenre"
              placeholder="e.g., University Romance, Noir"
              value={project.foundation.subgenre}
              onChange={(e) => updateFoundation({ subgenre: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sf-audience">Target audience</FieldLabel>
            <TextInput
              id="sf-audience"
              placeholder="e.g., Young Adult / New Adult"
              value={project.foundation.targetAudience}
              onChange={(e) => updateFoundation({ targetAudience: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="sf-format">Story format</FieldLabel>
              <SelectInput
                id="sf-format"
                value={project.foundation.storyFormat}
                onChange={(e) => updateFoundation({ storyFormat: e.target.value as StoryFormat })}
              >
                <option value="linear">Linear</option>
                <option value="branching">Branching</option>
                <option value="episodic">Episodic</option>
                <option value="route-based">Route-based</option>
                <option value="kinetic">Kinetic Novel</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="sf-chapters">Est. chapters</FieldLabel>
              <TextInput
                id="sf-chapters"
                type="number"
                min={1}
                max={100}
                className="tabular-nums"
                value={project.foundation.estimatedChapters}
                onChange={(e) =>
                  updateFoundation({ estimatedChapters: Math.max(1, Number(e.target.value) || 1) })
                }
              />
            </div>
          </div>
        </div>

        {/* Themes */}
        <div className="mt-5 border-t border-[#f2b6c6]/10 pt-5">
          <FieldLabel htmlFor="sf-theme-input" hint="Press Enter to add">
            Themes
          </FieldLabel>
          <div className="flex gap-2">
            <TextInput
              id="sf-theme-input"
              placeholder="Add a theme (e.g., Forgiveness, Memory)"
              value={themeInput}
              onChange={(e) => setThemeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTheme();
                }
              }}
            />
            <SecondaryButton type="button" onClick={addTheme}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </SecondaryButton>
          </div>
          {project.foundation.themes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#f5eff1]">
              {project.foundation.themes.map((theme) => (
                <span key={theme} className="inline-flex items-center gap-1.5 border-b border-[#f2b6c6]/30 pb-0.5">
                  <span>{theme}</span>
                  <button
                    type="button"
                    onClick={() => removeTheme(theme)}
                    aria-label={`Remove theme ${theme}`}
                    className="cursor-pointer text-[#8a7f85] hover:text-[#f2b6c6]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Premise Breakdown */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <div className="mb-5">
          <h2 className="font-display text-base font-semibold text-[#f5eff1]">Premise Breakdown</h2>
          <p className="mt-1 text-xs text-[#9f9398]">
            Six clear prompts that organize your premise without needing a prose synopsis.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {PREMISE_FIELDS.map((field) => (
            <div key={field.key}>
              <FieldLabel htmlFor={`prem-${field.key}`} hint={field.purpose}>
                {field.label}
              </FieldLabel>
              <TextArea
                id={`prem-${field.key}`}
                rows={4}
                placeholder={field.placeholder}
                value={project.foundation.premise[field.key]}
                onChange={(e) =>
                  updateFoundation({
                    premise: {
                      ...project.foundation.premise,
                      [field.key]: e.target.value,
                    },
                  })
                }
              />
            </div>
          ))}
        </div>
      </section>

      {/* Unresolved Ideas & Questions */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <div className="mb-5">
          <h2 className="font-display text-base font-semibold text-[#f5eff1]">
            Unresolved Ideas &amp; Questions
          </h2>
          <p className="mt-1 text-xs text-[#9f9398]">
            Park brainstorming ideas here as Unresolved or Proposed so you can keep writing without deciding everything upfront.
          </p>
        </div>

        <form onSubmit={addIdea} className="grid grid-cols-1 gap-3 border-b border-[#f2b6c6]/10 pb-5 md:grid-cols-12">
          <div className="md:col-span-4">
            <FieldLabel htmlFor="idea-title">Question or idea</FieldLabel>
            <TextInput
              id="idea-title"
              placeholder="e.g., Does Ren have a sibling?"
              value={ideaTitle}
              onChange={(e) => setIdeaTitle(e.target.value)}
            />
          </div>
          <div className="md:col-span-5">
            <FieldLabel htmlFor="idea-note">Details (optional)</FieldLabel>
            <TextInput
              id="idea-note"
              placeholder="Context, possibilities, or scene link"
              value={ideaNote}
              onChange={(e) => setIdeaNote(e.target.value)}
            />
          </div>
          <div className="flex items-end gap-2 md:col-span-3">
            <div className="flex-1">
              <FieldLabel htmlFor="idea-status">Status</FieldLabel>
              <SelectInput
                id="idea-status"
                value={ideaStatus}
                onChange={(e) => setIdeaStatus(e.target.value as InfoStatus)}
              >
                <option value="unresolved">Unresolved</option>
                <option value="proposed">Proposed</option>
                <option value="confirmed">Confirmed</option>
              </SelectInput>
            </div>
            <SecondaryButton type="submit" className="h-[38px]">
              Add
            </SecondaryButton>
          </div>
        </form>

        {project.foundation.unresolvedIdeas.length === 0 ? (
          <p className="pt-5 text-xs text-[#8a7f85]">
            No parked ideas yet. Add any open story question above.
          </p>
        ) : (
          <div className="divide-y divide-[#f2b6c6]/10">
            {project.foundation.unresolvedIdeas.map((idea) => (
              <div key={idea.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="min-w-[200px] flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-medium text-[#f5eff1]">{idea.title}</span>
                    <span aria-hidden="true" className="text-[#6f656b]">·</span>
                    <StatusText status={idea.status} />
                  </div>
                  {idea.note && (
                    <p className="mt-1 text-xs leading-relaxed text-[#a89da2]">{idea.note}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-[240px]">
                    <StatusSelector
                      label=""
                      value={idea.status}
                      onChange={(next) =>
                        updateFoundation({
                          unresolvedIdeas: project.foundation.unresolvedIdeas.map((i) =>
                            i.id === idea.id ? { ...i, status: next } : i,
                          ),
                        })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete idea ${idea.title}`}
                    onClick={() =>
                      updateFoundation({
                        unresolvedIdeas: project.foundation.unresolvedIdeas.filter((i) => i.id !== idea.id),
                      })
                    }
                    className="cursor-pointer rounded p-2 text-[#8a7f85] transition-colors hover:bg-[#f28b96]/12 hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
