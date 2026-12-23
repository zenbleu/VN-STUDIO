import React, { useMemo, useState } from 'react';
import {
  Plus,
  Copy,
  Archive,
  ArchiveRestore,
  Trash2,
  FolderOpen,
  Settings,
  Download,
} from 'lucide-react';
import type { ModuleId, VNProject } from '../../types/project';
import { PROJECT_TEMPLATES } from '../../utils/templates';
import { calculateProjectProgress } from '../../utils/validation';
import { formatTimeAgo } from '../../utils/id';
import {
  FieldLabel,
  LineTabs,
  Modal,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from '../ui/Primitives';

export function DashboardView({
  projects,
  activeProject,
  storageEngine,
  lastSavedAt,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onToggleArchive,
  onDeleteProject,
  onUpdateProjectMeta,
  onNavigate,
  onQuickBackup,
}: {
  projects: VNProject[];
  activeProject: VNProject;
  storageEngine: 'indexeddb' | 'localstorage';
  lastSavedAt: string | null;
  onSelectProject: (id: string) => void;
  onCreateProject: (templateId: string, title: string, author: string) => void;
  onDuplicateProject: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onUpdateProjectMeta: (patch: Partial<VNProject['metadata']>) => void;
  onNavigate: (mod: ModuleId) => void;
  onQuickBackup: () => void;
}) {
  const [filterTab, setFilterTab] = useState<'active' | 'archived'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('Studio Author');
  const [selectedTemplate, setSelectedTemplate] = useState('petal-sample');
  const [formError, setFormError] = useState('');

  const filteredProjects = useMemo(() => {
    return [...projects]
      .filter((p) => (filterTab === 'archived' ? p.metadata.archived : !p.metadata.archived))
      .sort((a, b) => new Date(b.metadata.updatedAt).getTime() - new Date(a.metadata.updatedAt).getTime());
  }, [projects, filterTab]);

  const activeProgress = useMemo(() => calculateProjectProgress(activeProject), [activeProject]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Please enter a project title.');
      return;
    }
    setFormError('');
    onCreateProject(selectedTemplate, newTitle.trim(), newAuthor.trim() || 'Studio Author');
    setNewTitle('');
    setCreateOpen(false);
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <ModuleHeader
        title="Project Dashboard"
        subtitle="Manage your visual novel projects, resume recent drafts, and track story completion offline."
        actions={
          <>
            <SecondaryButton type="button" onClick={() => setSettingsOpen(true)}>
              <Settings className="h-3.5 w-3.5" />
              <span>Project Settings</span>
            </SecondaryButton>
            <SecondaryButton type="button" onClick={onQuickBackup}>
              <Download className="h-3.5 w-3.5" />
              <span>Backup JSON</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Active project spotlight strip */}
      <section className="rounded-lg border border-[#f2b6c6]/18 bg-[#171418] p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9f9398]">
              <span className="text-[#f2b6c6]">Current Workspace</span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.foundation.genre || 'Unassigned genre'}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{activeProject.foundation.storyFormat} format</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#f5eff1]">
              {activeProject.metadata.title}
            </h2>
            {activeProject.metadata.subtitle && (
              <p className="mt-1 max-w-2xl text-sm text-[#b8adb2]">
                {activeProject.metadata.subtitle}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton type="button" onClick={() => onNavigate('architecture')}>
              Open Story Map
            </SecondaryButton>
            <PrimaryButton type="button" onClick={() => onNavigate('script')}>
              Continue Writing
            </PrimaryButton>
          </div>
        </div>

        {/* Hairline progress bar */}
        <div className="mt-6">
          <div className="mb-2 flex items-baseline justify-between text-xs">
            <span className="text-[#b8adb2]">Overall project progress</span>
            <span className="font-mono tabular-nums text-[#f2b6c6]">
              {activeProgress.overallPercent}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#262129]">
            <div
              className="h-full rounded-full bg-[#f2b6c6] transition-all duration-300"
              style={{ width: `${activeProgress.overallPercent}%` }}
            />
          </div>
        </div>

        {/* Clean metric row separated by subtle hairline dividers */}
        <div className="mt-6 grid grid-cols-2 gap-6 border-t border-[#f2b6c6]/10 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#8a7f85]">Scenes completed</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#f5eff1]">
              {activeProgress.completedScenes}
              <span className="text-[#8a7f85]"> / {activeProgress.totalScenes}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8a7f85]">Script blocks · words</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#f5eff1]">
              {activeProgress.totalBlocks}
              <span className="text-xs text-[#8a7f85]"> · {activeProgress.totalWords}w</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8a7f85]">Canon status</p>
            <p className="mt-1 font-mono text-sm tabular-nums text-[#f5eff1]">
              <span className="text-[#9fd4b6]">{activeProgress.confirmedCount}</span>
              <span className="text-[#8a7f85]"> / </span>
              <span className="text-[#e6c88a]">{activeProgress.proposedCount}</span>
              <span className="text-[#8a7f85]"> / </span>
              <span className="text-[#f2a8b8]">{activeProgress.unresolvedCount}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#8a7f85]">Confirmed / Proposed / Open</p>
          </div>
          <div>
            <p className="text-xs text-[#8a7f85]">Autosave &amp; backup</p>
            <p className="mt-1 text-sm font-medium text-[#f5eff1]">
              {activeProject.metadata.settings.autosaveEnabled ? 'Autosave on' : 'Manual save'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8a7f85]">
              {formatTimeAgo(lastSavedAt ?? activeProject.metadata.updatedAt)} ·{' '}
              {storageEngine === 'indexeddb' ? 'IndexedDB' : 'Local storage'}
            </p>
          </div>
        </div>
      </section>

      {/* Recently edited projects list */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <LineTabs
            tabs={[
              {
                id: 'active',
                label: 'Active Projects',
                count: projects.filter((p) => !p.metadata.archived).length,
              },
              {
                id: 'archived',
                label: 'Archived',
                count: projects.filter((p) => p.metadata.archived).length,
              },
            ]}
            active={filterTab}
            onChange={setFilterTab}
          />
          <span className="text-xs text-[#8a7f85]">Sorted by recently edited</span>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#f2b6c6]/18 bg-[#171418]/50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#f5eff1]">
              {filterTab === 'archived' ? 'No archived projects' : 'No active projects yet'}
            </p>
            <p className="mt-1 text-xs text-[#8a7f85]">
              {filterTab === 'archived'
                ? 'Archive a project to keep your main workspace uncluttered.'
                : 'Create a new visual novel project from a template or blank structure.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#f2b6c6]/10 overflow-hidden rounded-lg border border-[#f2b6c6]/14 bg-[#171418]">
            {filteredProjects.map((proj) => {
              const prog = calculateProjectProgress(proj);
              const isCurrent = proj.metadata.id === activeProject.metadata.id;
              return (
                <div
                  key={proj.metadata.id}
                  className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 ${
                    isCurrent ? 'bg-[#f2b6c6]/6' : 'hover:bg-[#1e1a20]'
                  }`}
                >
                  <div className="min-w-[220px] flex-1">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.metadata.id)}
                        className="cursor-pointer text-left font-display text-base font-medium text-[#f5eff1] transition-colors hover:text-[#f8cfd9]"
                      >
                        {proj.metadata.title}
                      </button>
                      {isCurrent && (
                        <span className="text-[11px] font-medium text-[#f2b6c6]">Open</span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8a7f85]">
                      <span>{proj.foundation.genre || 'Draft'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.chapters.length} chapters</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{prog.charactersCount} characters</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{prog.overallPercent}% ready</span>
                      <span aria-hidden="true">·</span>
                      <span>Edited {formatTimeAgo(proj.metadata.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {!isCurrent && (
                      <SecondaryButton
                        type="button"
                        onClick={() => onSelectProject(proj.metadata.id)}
                        aria-label={`Open ${proj.metadata.title}`}
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Open</span>
                      </SecondaryButton>
                    )}
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj.metadata.id)}
                      aria-label={`Duplicate ${proj.metadata.title}`}
                      title="Duplicate project"
                      className="cursor-pointer rounded-md border border-[#f2b6c6]/14 p-2 text-[#b8adb2] transition-colors hover:border-[#f2b6c6]/40 hover:text-[#f5eff1]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(proj.metadata.id)}
                      aria-label={
                        proj.metadata.archived
                          ? `Restore ${proj.metadata.title}`
                          : `Archive ${proj.metadata.title}`
                      }
                      title={proj.metadata.archived ? 'Restore project' : 'Archive project'}
                      className="cursor-pointer rounded-md border border-[#f2b6c6]/14 p-2 text-[#b8adb2] transition-colors hover:border-[#f2b6c6]/40 hover:text-[#f5eff1]"
                    >
                      {proj.metadata.archived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.metadata.id)}
                        aria-label={`Delete ${proj.metadata.title}`}
                        title="Delete project"
                        className="cursor-pointer rounded-md border border-[#f28b96]/20 p-2 text-[#d48b95] transition-colors hover:border-[#f28b96]/55 hover:bg-[#f28b96]/10 hover:text-[#f8b3bb]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create New Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setFormError('');
        }}
        title="Create New Project"
        subtitle="Start with a predefined story structure or a blank flexible workspace."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-5">
          <div>
            <FieldLabel htmlFor="new-proj-title">Project title</FieldLabel>
            <TextInput
              id="new-proj-title"
              placeholder="e.g., After the Last Train"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError('');
              }}
              autoFocus
            />
            {formError && <p className="mt-1.5 text-xs text-[#f28b96]">{formError}</p>}
          </div>

          <div>
            <FieldLabel htmlFor="new-proj-author">Author name</FieldLabel>
            <TextInput
              id="new-proj-author"
              value={newAuthor}
              onChange={(e) => setNewAuthor(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel>Choose a starting template</FieldLabel>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PROJECT_TEMPLATES.map((tpl) => {
                const selected = tpl.id === selectedTemplate;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`cursor-pointer rounded-md border p-3.5 text-left transition-colors duration-150 ${
                      selected
                        ? 'border-[#f2b6c6]/60 bg-[#f2b6c6]/10'
                        : 'border-[#f2b6c6]/14 bg-[#141115] hover:border-[#f2b6c6]/30'
                    }`}
                  >
                    <p className="font-display text-sm font-medium text-[#f5eff1]">{tpl.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#f2b6c6]">{tpl.formatLabel}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9f9398]">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#f2b6c6]/12 pt-4">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit">Create Project</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Project Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Project Settings"
        subtitle={`Configure metadata and preferences for "${activeProject.metadata.title}".`}
      >
        <div className="flex flex-col gap-4">
          <div>
            <FieldLabel htmlFor="set-title">Project title</FieldLabel>
            <TextInput
              id="set-title"
              value={activeProject.metadata.title}
              onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="set-sub">Tagline / short description</FieldLabel>
            <TextArea
              id="set-sub"
              rows={2}
              value={activeProject.metadata.subtitle}
              onChange={(e) => onUpdateProjectMeta({ subtitle: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="set-author">Author</FieldLabel>
              <TextInput
                id="set-author"
                value={activeProject.metadata.author}
                onChange={(e) => onUpdateProjectMeta({ author: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel htmlFor="set-aspect">Preview aspect ratio</FieldLabel>
              <SelectInput
                id="set-aspect"
                value={activeProject.metadata.settings.aspectRatio}
                onChange={(e) =>
                  onUpdateProjectMeta({
                    settings: {
                      ...activeProject.metadata.settings,
                      aspectRatio: e.target.value as VNProject['metadata']['settings']['aspectRatio'],
                    },
                  })
                }
              >
                <option value="16:9">16:9 Widescreen</option>
                <option value="4:3">4:3 Classic</option>
                <option value="21:9">21:9 Cinematic</option>
              </SelectInput>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="set-engine">Export profile</FieldLabel>
              <SelectInput
                id="set-engine"
                value={activeProject.metadata.settings.targetEngine}
                onChange={(e) =>
                  onUpdateProjectMeta({
                    settings: {
                      ...activeProject.metadata.settings,
                      targetEngine: e.target.value as VNProject['metadata']['settings']['targetEngine'],
                    },
                  })
                }
              >
                <option value="vn-studio-json">VN Studio Standard JSON</option>
                <option value="renpy-prep">Ren’Py Adapter Prep</option>
                <option value="unity-prep">Unity / Godot Prep</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel htmlFor="set-color">Default speaker accent</FieldLabel>
              <div className="flex items-center gap-2">
                <input
                  id="set-color"
                  type="color"
                  value={activeProject.metadata.settings.defaultSpeakerColor}
                  onChange={(e) =>
                    onUpdateProjectMeta({
                      settings: {
                        ...activeProject.metadata.settings,
                        defaultSpeakerColor: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-12 cursor-pointer rounded border border-[#f2b6c6]/20 bg-[#141115]"
                />
                <span className="font-mono text-xs text-[#b8adb2]">
                  {activeProject.metadata.settings.defaultSpeakerColor}
                </span>
              </div>
            </div>
          </div>

          <label className="mt-1 flex cursor-pointer items-center justify-between gap-4 rounded-md border border-[#f2b6c6]/12 bg-[#141115] px-3.5 py-3">
            <div>
              <p className="text-xs font-medium text-[#f5eff1]">Automatic local saving</p>
              <p className="text-[11px] text-[#8a7f85]">
                Persist every edit locally to {storageEngine === 'indexeddb' ? 'IndexedDB' : 'localStorage'}.
              </p>
            </div>
            <input
              type="checkbox"
              checked={activeProject.metadata.settings.autosaveEnabled}
              onChange={(e) =>
                onUpdateProjectMeta({
                  settings: {
                    ...activeProject.metadata.settings,
                    autosaveEnabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 accent-[#f2b6c6]"
            />
          </label>

          <div className="flex items-center justify-end border-t border-[#f2b6c6]/12 pt-4">
            <PrimaryButton type="button" onClick={() => setSettingsOpen(false)}>
              Done
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Delete Project"
        subtitle="This removes the project from your local offline database."
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[#c9bec3]">
          Are you sure you want to permanently delete this project? Consider exporting a JSON backup first.
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <SecondaryButton type="button" onClick={() => setConfirmDeleteId(null)}>
            Cancel
          </SecondaryButton>
          <button
            type="button"
            onClick={() => {
              if (confirmDeleteId) onDeleteProject(confirmDeleteId);
              setConfirmDeleteId(null);
            }}
            className="cursor-pointer rounded-md border border-[#f28b96]/60 bg-[#f28b96]/20 px-4 py-2 text-xs font-semibold text-[#ffd7dc] transition-colors hover:bg-[#f28b96]/35"
          >
            Delete Permanently
          </button>
        </div>
      </Modal>
    </div>
  );
}
