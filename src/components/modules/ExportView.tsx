import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Info,
  Upload,
  XCircle,
} from 'lucide-react';
import type { ModuleId, ValidationIssue, VNProject } from '../../types/project';
import {
  buildExportPayload,
  downloadJsonFile,
  parseImportedProject,
  type ExportScope,
} from '../../utils/exportJson';
import { validateProject } from '../../utils/validation';
import {
  LineTabs,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  TextArea,
} from '../ui/Primitives';

const EXPORT_SCOPES: Array<{ id: ExportScope; label: string; suffix: string }> = [
  { id: 'complete', label: 'Complete Project', suffix: 'project' },
  { id: 'outline', label: 'Story Outline', suffix: 'outline' },
  { id: 'characters', label: 'Characters', suffix: 'characters' },
  { id: 'worldbuilding', label: 'Worldbuilding', suffix: 'worldbuilding' },
  { id: 'script', label: 'VN Script', suffix: 'script' },
];

export function ExportView({
  project,
  onJumpToIssue,
  onImportProject,
  onRecordBackup,
}: {
  project: VNProject;
  onJumpToIssue: (issue: ValidationIssue) => void;
  onImportProject: (imported: VNProject, summary: string) => void;
  onRecordBackup: () => void;
}) {
  const [scope, setScope] = useState<ExportScope>('complete');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'error' | 'warning' | 'info'>('all');
  const [copied, setCopied] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const issues = useMemo(() => validateProject(project), [project]);
  const filteredIssues = useMemo(
    () => (severityFilter === 'all' ? issues : issues.filter((i) => i.severity === severityFilter)),
    [issues, severityFilter],
  );

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  const exportPayload = useMemo(() => buildExportPayload(project, scope), [project, scope]);
  const exportString = useMemo(() => JSON.stringify(exportPayload, null, 2), [exportPayload]);

  const slugTitle = project.metadata.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'vn-project';

  const handleDownload = () => {
    const scopeInfo = EXPORT_SCOPES.find((s) => s.id === scope)!;
    downloadJsonFile(exportPayload, `${slugTitle}-${scopeInfo.suffix}.json`);
    if (scope === 'complete') onRecordBackup();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const processImport = (raw: string) => {
    const res = parseImportedProject(raw);
    if (!res.ok) {
      setImportStatus({ ok: false, message: res.error });
      return;
    }
    setImportStatus({ ok: true, message: res.summary });
    setPasteJson('');
    onImportProject(res.project, res.summary);
  };

  return (
    <div className="flex flex-col gap-7">
      <ModuleHeader
        title="Validation & Export"
        subtitle="Audit references, branching paths, uninitialized variables, and continuity before exporting engine-agnostic JSON."
        actions={
          <PrimaryButton type="button" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
            <span>Download JSON</span>
          </PrimaryButton>
        }
      />

      {/* Validation Summary & Issue List */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f2b6c6]/12 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#f5eff1]">
              Project Health Check
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#f28b96] tabular-nums">{errorCount} errors</span>
              <span aria-hidden="true" className="text-[#6f656b]">·</span>
              <span className="text-[#e6c88a] tabular-nums">{warningCount} warnings</span>
              <span aria-hidden="true" className="text-[#6f656b]">·</span>
              <span className="text-[#a8cbd4] tabular-nums">{infoCount} notes</span>
            </div>
          </div>

          <LineTabs
            tabs={[
              { id: 'all', label: 'All', count: issues.length },
              { id: 'error', label: 'Errors', count: errorCount },
              { id: 'warning', label: 'Warnings', count: warningCount },
              { id: 'info', label: 'Notes', count: infoCount },
            ]}
            active={severityFilter}
            onChange={setSeverityFilter}
          />
        </div>

        {filteredIssues.length === 0 ? (
          <div className="flex items-center gap-3 py-8 text-sm text-[#9fd4b6]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>No issues found in this filter. Your project structure looks clean and ready to export.</span>
          </div>
        ) : (
          <div className="divide-y divide-[#f2b6c6]/10">
            {filteredIssues.map((issue) => (
              <div
                key={issue.id}
                className="flex flex-wrap items-start justify-between gap-4 py-3.5"
              >
                <div className="flex min-w-[220px] flex-1 items-start gap-3">
                  {issue.severity === 'error' ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f28b96]" />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#e6c88a]" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#a8cbd4]" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-[#f5eff1]">{issue.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#a89da2]">{issue.detail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToIssue(issue)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#f2b6c6] hover:underline"
                >
                  <span>Inspect</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* JSON Export Preview & Scopes */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <LineTabs
            tabs={EXPORT_SCOPES.map((s) => ({ id: s.id, label: s.label }))}
            active={scope}
            onChange={setScope}
          />
          <div className="flex items-center gap-2">
            <SecondaryButton type="button" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5 text-[#9fd4b6]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              <span>Export File</span>
            </PrimaryButton>
          </div>
        </div>

        <pre className="max-h-[420px] overflow-auto rounded-md border border-[#f2b6c6]/12 bg-[#110f12] p-4 font-mono text-xs leading-relaxed text-[#d9ced3]">
          {exportString}
        </pre>
      </section>

      {/* Import Project JSON */}
      <section className="rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#f5eff1]">
              Import Project JSON
            </h2>
            <p className="mt-1 text-xs text-[#9f9398]">
              Load a previously exported VN Studio Complete Project JSON file. Imported projects receive a fresh ID so existing work is never overwritten.
            </p>
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => processImport(String(reader.result ?? ''));
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
            <SecondaryButton type="button" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              <span>Choose JSON File</span>
            </SecondaryButton>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <TextArea
            rows={4}
            placeholder="Or paste exported VN Studio JSON here…"
            value={pasteJson}
            onChange={(e) => setPasteJson(e.target.value)}
            className="font-mono text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {importStatus ? (
              <p className={`text-xs ${importStatus.ok ? 'text-[#9fd4b6]' : 'text-[#f28b96]'}`}>
                {importStatus.message}
              </p>
            ) : (
              <span className="text-xs text-[#7e7379]">Supports schema v1.0.0</span>
            )}
            <SecondaryButton
              type="button"
              disabled={!pasteJson.trim()}
              onClick={() => processImport(pasteJson)}
            >
              Import Pasted JSON
            </SecondaryButton>
          </div>
        </div>
      </section>
    </div>
  );
}

export type _UnusedModuleGuard = ModuleId;
