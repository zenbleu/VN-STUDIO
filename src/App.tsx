import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Play } from 'lucide-react';
import type { ModuleId, ValidationIssue, VNProject } from './types/project';
import { createProjectFromTemplate, createSamplePetalProject } from './utils/templates';
import {
  deleteProjectById,
  getActiveProjectKey,
  loadAllProjects,
  saveProject,
} from './utils/storage';
import { buildExportPayload, downloadJsonFile } from './utils/exportJson';
import { validateProject } from './utils/validation';
import { createId, formatTimeAgo } from './utils/id';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/modules/DashboardView';
import { FoundationView } from './components/modules/FoundationView';
import { ArchitectureView } from './components/modules/ArchitectureView';
import { StoryBibleView } from './components/modules/StoryBibleView';
import { CharactersView } from './components/modules/CharactersView';
import { WorldbuildingView } from './components/modules/WorldbuildingView';
import { TimelineView } from './components/modules/TimelineView';
import { ScriptEditorView } from './components/modules/ScriptEditorView';
import { VariablesView } from './components/modules/VariablesView';
import { AssetsView } from './components/modules/AssetsView';
import { ExportView } from './components/modules/ExportView';
import { VNPlayerModal } from './components/modules/VNPlayerModal';
import { SecondaryButton } from './components/ui/Primitives';

const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  foundation: 'Story Foundation',
  architecture: 'Story Architecture',
  story_bible: 'Story Bible',
  characters: 'Characters',
  worldbuilding: 'Worldbuilding',
  timeline: 'Timeline',
  script: 'Script Editor',
  variables: 'Variables',
  assets: 'Assets',
  export: 'Export',
};

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [storageEngine, setStorageEngine] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [projects, setProjects] = useState<VNProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [quickPlayerOpen, setQuickPlayerOpen] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Load projects from offline IndexedDB on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { projects: loaded, engine } = await loadAllProjects();
      if (cancelled) return;
      setStorageEngine(engine);

      if (loaded.length > 0) {
        setProjects(loaded);
        const savedId = localStorage.getItem(getActiveProjectKey());
        const chosen = loaded.find((p) => p.metadata.id === savedId) ?? loaded[0];
        setActiveProjectId(chosen.metadata.id);
        setSelectedChapterId(chosen.chapters[0]?.id ?? null);
        setSelectedSceneId(chosen.chapters[0]?.scenes[0]?.id ?? null);
        setSelectedBlockId(chosen.chapters[0]?.scenes[0]?.blocks[0]?.id ?? null);
        setLastSavedAt(chosen.metadata.updatedAt);
      } else {
        const sample = createSamplePetalProject();
        await saveProject(sample);
        if (cancelled) return;
        setProjects([sample]);
        setActiveProjectId(sample.metadata.id);
        setSelectedChapterId(sample.chapters[0]?.id ?? null);
        setSelectedSceneId(sample.chapters[0]?.scenes[0]?.id ?? null);
        setSelectedBlockId(sample.chapters[0]?.scenes[0]?.blocks[0]?.id ?? null);
        setLastSavedAt(sample.metadata.updatedAt);
        localStorage.setItem(getActiveProjectKey(), sample.metadata.id);
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.metadata.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId],
  );

  const issueCount = useMemo(
    () =>
      activeProject
        ? validateProject(activeProject).filter((i) => i.severity !== 'info').length
        : 0,
    [activeProject],
  );

  const scheduleSave = (updatedProject: VNProject) => {
    if (!updatedProject.metadata.settings.autosaveEnabled) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveProject(updatedProject).then(() => {
        setLastSavedAt(updatedProject.metadata.updatedAt);
      });
    }, 350);
  };

  const updateActiveProject = (updater: (prev: VNProject) => VNProject) => {
    const now = new Date().toISOString();
    setProjects((prevList) =>
      prevList.map((proj) => {
        if (proj.metadata.id !== activeProjectId) return proj;
        const next = updater(proj);
        const stamped: VNProject = {
          ...next,
          metadata: { ...next.metadata, updatedAt: now },
        };
        scheduleSave(stamped);
        return stamped;
      }),
    );
  };

  const selectProject = (id: string) => {
    const target = projects.find((p) => p.metadata.id === id);
    if (!target) return;
    setActiveProjectId(id);
    localStorage.setItem(getActiveProjectKey(), id);
    setSelectedChapterId(target.chapters[0]?.id ?? null);
    setSelectedSceneId(target.chapters[0]?.scenes[0]?.id ?? null);
    setSelectedBlockId(target.chapters[0]?.scenes[0]?.blocks[0]?.id ?? null);
    setLastSavedAt(target.metadata.updatedAt);
    showToast(`Opened "${target.metadata.title}"`);
  };

  const handleCreateProject = (templateId: string, title: string, author: string) => {
    const nextProj = createProjectFromTemplate(templateId, title, author);
    setProjects((prev) => [nextProj, ...prev]);
    saveProject(nextProj);
    setActiveProjectId(nextProj.metadata.id);
    localStorage.setItem(getActiveProjectKey(), nextProj.metadata.id);
    setSelectedChapterId(nextProj.chapters[0]?.id ?? null);
    setSelectedSceneId(nextProj.chapters[0]?.scenes[0]?.id ?? null);
    setSelectedBlockId(nextProj.chapters[0]?.scenes[0]?.blocks[0]?.id ?? null);
    setLastSavedAt(nextProj.metadata.updatedAt);
    setActiveModule('foundation');
    showToast(`Created "${nextProj.metadata.title}"`);
  };

  const handleDuplicateProject = (id: string) => {
    const source = projects.find((p) => p.metadata.id === id);
    if (!source) return;
    const now = new Date().toISOString();
    const copy: VNProject = {
      ...JSON.parse(JSON.stringify(source)),
      metadata: {
        ...source.metadata,
        id: createId('proj'),
        title: `${source.metadata.title} (Copy)`,
        createdAt: now,
        updatedAt: now,
        archived: false,
      },
    };
    setProjects((prev) => [copy, ...prev]);
    saveProject(copy);
    showToast(`Duplicated "${source.metadata.title}"`);
  };

  const handleToggleArchive = (id: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.metadata.id !== id) return p;
        const next: VNProject = {
          ...p,
          metadata: {
            ...p.metadata,
            archived: !p.metadata.archived,
            updatedAt: new Date().toISOString(),
          },
        };
        saveProject(next);
        showToast(next.metadata.archived ? 'Project archived' : 'Project restored');
        return next;
      }),
    );
  };

  const handleDeleteProject = (id: string) => {
    const remaining = projects.filter((p) => p.metadata.id !== id);
    if (remaining.length === 0) return;
    setProjects(remaining);
    deleteProjectById(id);
    if (activeProjectId === id) {
      selectProject(remaining[0].metadata.id);
    }
    showToast('Project deleted');
  };

  const handleOpenScene = (chapterId: string, sceneId: string, blockId?: string) => {
    setSelectedChapterId(chapterId);
    setSelectedSceneId(sceneId);
    setSelectedBlockId(blockId ?? null);
    setActiveModule('script');
  };

  const handleJumpToIssue = (issue: ValidationIssue) => {
    if (issue.targetModule === 'script' && issue.targetChapterId && issue.targetSceneId) {
      handleOpenScene(issue.targetChapterId, issue.targetSceneId, issue.targetBlockId);
      return;
    }
    setActiveModule(issue.targetModule);
  };

  const handleImportProject = (imported: VNProject, summary: string) => {
    setProjects((prev) => [imported, ...prev]);
    saveProject(imported);
    setActiveProjectId(imported.metadata.id);
    localStorage.setItem(getActiveProjectKey(), imported.metadata.id);
    setSelectedChapterId(imported.chapters[0]?.id ?? null);
    setSelectedSceneId(imported.chapters[0]?.scenes[0]?.id ?? null);
    setSelectedBlockId(imported.chapters[0]?.scenes[0]?.blocks[0]?.id ?? null);
    showToast(summary);
  };

  const handleQuickBackup = () => {
    if (!activeProject) return;
    const payload = buildExportPayload(activeProject, 'complete');
    const slug =
      activeProject.metadata.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'vn-project';
    downloadJsonFile(payload, `${slug}-backup.json`);
    updateActiveProject((prev) => ({
      ...prev,
      metadata: { ...prev.metadata, lastBackupAt: new Date().toISOString() },
    }));
    showToast('Downloaded full project JSON backup');
  };

  if (!hydrated || !activeProject) {
    return (
      <div className="flex h-full items-center justify-center bg-[#110f12] text-sm text-[#a89da2]">
        Loading offline workspace…
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#110f12] text-[#f5eff1]">
      <Sidebar
        activeModule={activeModule}
        onSelect={setActiveModule}
        projectTitle={activeProject.metadata.title}
        issueCount={issueCount}
        openMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean single-row workspace top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#f2b6c6]/12 bg-[#141115] px-4 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="cursor-pointer rounded p-1.5 text-[#b8adb2] hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden truncate text-[#8a7f85] sm:inline">
                {activeProject.metadata.title}
              </span>
              <span className="hidden text-[#6f656b] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate whitespace-nowrap font-medium text-[#f5eff1]">
                {MODULE_LABELS[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden whitespace-nowrap text-xs text-[#8a7f85] md:inline">
              Saved {formatTimeAgo(lastSavedAt)}
            </span>
            <SecondaryButton
              type="button"
              onClick={() => setQuickPlayerOpen(true)}
              className="py-1.5"
            >
              <Play className="h-3.5 w-3.5 text-[#f2b6c6]" />
              <span className="whitespace-nowrap">Preview</span>
            </SecondaryButton>
          </div>
        </header>

        {/* Scrollable main content canvas */}
        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8 lg:py-7">
          {activeModule === 'dashboard' && (
            <DashboardView
              projects={projects}
              activeProject={activeProject}
              storageEngine={storageEngine}
              lastSavedAt={lastSavedAt}
              onSelectProject={selectProject}
              onCreateProject={handleCreateProject}
              onDuplicateProject={handleDuplicateProject}
              onToggleArchive={handleToggleArchive}
              onDeleteProject={handleDeleteProject}
              onUpdateProjectMeta={(patch) =>
                updateActiveProject((prev) => ({
                  ...prev,
                  metadata: { ...prev.metadata, ...patch },
                }))
              }
              onNavigate={setActiveModule}
              onQuickBackup={handleQuickBackup}
            />
          )}

          {activeModule === 'foundation' && (
            <FoundationView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'architecture' && (
            <ArchitectureView
              project={activeProject}
              onChange={updateActiveProject}
              onOpenScene={(chId, scId) => handleOpenScene(chId, scId)}
            />
          )}

          {activeModule === 'story_bible' && (
            <StoryBibleView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'characters' && (
            <CharactersView
              project={activeProject}
              onChange={updateActiveProject}
              onOpenScene={(chId, scId) => handleOpenScene(chId, scId)}
            />
          )}

          {activeModule === 'worldbuilding' && (
            <WorldbuildingView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'timeline' && (
            <TimelineView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'script' && (
            <ScriptEditorView
              project={activeProject}
              selectedChapterId={selectedChapterId}
              selectedSceneId={selectedSceneId}
              selectedBlockId={selectedBlockId}
              onSelectChapter={setSelectedChapterId}
              onSelectScene={setSelectedSceneId}
              onSelectBlock={setSelectedBlockId}
              onChange={updateActiveProject}
            />
          )}

          {activeModule === 'variables' && (
            <VariablesView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'assets' && (
            <AssetsView project={activeProject} onChange={updateActiveProject} />
          )}

          {activeModule === 'export' && (
            <ExportView
              project={activeProject}
              onJumpToIssue={handleJumpToIssue}
              onImportProject={handleImportProject}
              onRecordBackup={() =>
                updateActiveProject((prev) => ({
                  ...prev,
                  metadata: { ...prev.metadata, lastBackupAt: new Date().toISOString() },
                }))
              }
            />
          )}
        </main>
      </div>

      <VNPlayerModal
        open={quickPlayerOpen}
        onClose={() => setQuickPlayerOpen(false)}
        project={activeProject}
        initialSceneId={selectedSceneId ?? undefined}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-[#f2b6c6]/35 bg-[#1e1a20] px-4 py-2.5 text-xs font-medium text-[#f5eff1]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
