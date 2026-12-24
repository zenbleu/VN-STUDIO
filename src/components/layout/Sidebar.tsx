import React from 'react';
import {
  LayoutGrid,
  Compass,
  GitBranch,
  BookOpen,
  Users,
  Globe2,
  Clock,
  ScrollText,
  SlidersHorizontal,
  Image as ImageIcon,
  Download,
  X,
} from 'lucide-react';
import type { ModuleId } from '../../types/project';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'plan' | 'world' | 'build';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, group: 'plan' },
  { id: 'foundation', label: 'Story Foundation', icon: Compass, group: 'plan' },
  { id: 'architecture', label: 'Story Architecture', icon: GitBranch, group: 'plan' },
  { id: 'story_bible', label: 'Story Bible', icon: BookOpen, group: 'world' },
  { id: 'characters', label: 'Characters', icon: Users, group: 'world' },
  { id: 'worldbuilding', label: 'Worldbuilding', icon: Globe2, group: 'world' },
  { id: 'timeline', label: 'Timeline', icon: Clock, group: 'world' },
  { id: 'script', label: 'Script Editor', icon: ScrollText, group: 'build' },
  { id: 'variables', label: 'Variables', icon: SlidersHorizontal, group: 'build' },
  { id: 'assets', label: 'Assets', icon: ImageIcon, group: 'build' },
  { id: 'export', label: 'Export', icon: Download, group: 'build' },
];

const GROUP_LABELS: Array<{ id: NavItem['group']; label: string }> = [
  { id: 'plan', label: 'Overview & Structure' },
  { id: 'world', label: 'Story & Lore' },
  { id: 'build', label: 'Production' },
];

export function Sidebar({
  activeModule,
  onSelect,
  projectTitle,
  issueCount,
  openMobile,
  onCloseMobile,
}: {
  activeModule: ModuleId;
  onSelect: (id: ModuleId) => void;
  projectTitle: string;
  issueCount: number;
  openMobile: boolean;
  onCloseMobile: () => void;
}) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#171418]">
      <div className="flex h-14 items-center justify-between border-b border-[#f2b6c6]/12 px-5">
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/VN-Studio-App-Logo_b26b5573.jpeg`}
            alt="VN Studio logo"
            className="h-7 w-7 shrink-0 rounded-md border border-[#f2b6c6]/25 object-cover"
          />
          <span className="font-display text-base font-semibold tracking-tight text-[#f5eff1]">
            VN <span className="text-[#f2b6c6]">Studio</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="cursor-pointer rounded p-1 text-[#9f9398] hover:text-[#f5eff1] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-[#f2b6c6]/10 px-5 py-3">
        <p className="text-[11px] text-[#8a7f85]">Active project</p>
        <p className="mt-0.5 truncate text-xs font-medium text-[#f5eff1]" title={projectTitle}>
          {projectTitle}
        </p>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="flex flex-col gap-5">
          {GROUP_LABELS.map((grp) => (
            <div key={grp.id}>
              <p className="mb-1.5 px-2.5 text-[11px] font-medium text-[#7e7379]">
                {grp.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {NAV_ITEMS.filter((item) => item.group === grp.id).map((item) => {
                  const Icon = item.icon;
                  const active = item.id === activeModule;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      className={`group flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors duration-150 ${
                        active
                          ? 'nav-line-active text-[#fdeef2]'
                          : 'text-[#a89da2] hover:bg-[#f2b6c6]/5 hover:text-[#f5eff1]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#f2b6c6]' : 'text-[#84787e] group-hover:text-[#c9bec3]'
                          }`}
                        />
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      </span>
                      {item.id === 'export' && issueCount > 0 && (
                        <span className="font-mono text-[11px] tabular-nums text-[#e6c88a]">
                          {issueCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden h-full w-[228px] shrink-0 border-r border-[#f2b6c6]/12 lg:block">
        {navContent}
      </aside>
      {openMobile && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Project navigation"
        >
          <div
            className="fixed inset-0 bg-[#09070a]/75"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[250px] border-r border-[#f2b6c6]/18">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
