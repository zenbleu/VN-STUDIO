import React from 'react';
import { X } from 'lucide-react';
import type { InfoStatus } from '../../types/project';

export function StatusText({ status }: { status: InfoStatus }) {
  const map: Record<InfoStatus, { label: string; color: string }> = {
    confirmed: { label: 'Confirmed', color: 'text-[#9fd4b6]' },
    proposed: { label: 'Proposed', color: 'text-[#e6c88a]' },
    unresolved: { label: 'Unresolved', color: 'text-[#f2a8b8]' },
  };
  const info = map[status];
  return <span className={`text-xs font-medium tracking-wide ${info.color}`}>{info.label}</span>;
}

export function StatusSelector({
  value,
  onChange,
  label = 'Information status',
}: {
  value: InfoStatus;
  onChange: (next: InfoStatus) => void;
  label?: string;
}) {
  const options: Array<{ id: InfoStatus; label: string; activeCls: string }> = [
    {
      id: 'confirmed',
      label: 'Confirmed',
      activeCls: 'border-[#9fd4b6]/50 bg-[#9fd4b6]/10 text-[#9fd4b6]',
    },
    {
      id: 'proposed',
      label: 'Proposed',
      activeCls: 'border-[#e6c88a]/50 bg-[#e6c88a]/10 text-[#e6c88a]',
    },
    {
      id: 'unresolved',
      label: 'Unresolved',
      activeCls: 'border-[#f2b6c6]/50 bg-[#f2b6c6]/12 text-[#f2b6c6]',
    },
  ];
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-[#b8adb2]">{label}</span>
      <div className="grid grid-cols-3 gap-1 rounded-md border border-[#f2b6c6]/12 bg-[#141115] p-1">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`cursor-pointer whitespace-nowrap rounded px-2 py-1.5 text-xs font-medium transition-colors duration-150 ${
              value === opt.id
                ? `border ${opt.activeCls}`
                : 'border border-transparent text-[#8a7f85] hover:text-[#f5eff1]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-xs font-medium text-[#c9bec3]">
        {children}
      </label>
      {hint && <span className="text-[11px] text-[#8a7f85]">{hint}</span>}
    </div>
  );
}

export function TextInput(
  props: React.InputHTMLAttributes<HTMLInputElement>,
) {
  return (
    <input
      {...props}
      className={`w-full rounded-md border border-[#f2b6c6]/14 bg-[#141115] px-3 py-2 text-sm text-[#f5eff1] placeholder:text-[#6f656b] transition-colors duration-150 focus:border-[#f2b6c6]/50 focus:outline-none ${props.className ?? ''}`}
    />
  );
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea
      {...props}
      className={`w-full resize-y rounded-md border border-[#f2b6c6]/14 bg-[#141115] px-3 py-2 text-sm leading-relaxed text-[#f5eff1] placeholder:text-[#6f656b] transition-colors duration-150 focus:border-[#f2b6c6]/50 focus:outline-none ${props.className ?? ''}`}
    />
  );
}

export function SelectInput(
  props: React.SelectHTMLAttributes<HTMLSelectElement>,
) {
  return (
    <select
      {...props}
      className={`w-full rounded-md border border-[#f2b6c6]/14 bg-[#141115] px-3 py-2 text-sm text-[#f5eff1] transition-colors duration-150 focus:border-[#f2b6c6]/50 focus:outline-none ${props.className ?? ''}`}
    />
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-[#f2b6c6]/60 bg-[#f2b6c6] px-4 py-2 text-xs font-semibold text-[#171115] transition-colors duration-150 hover:bg-[#f8cfd9] disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-[#f2b6c6]/20 bg-[#1e1a20] px-3.5 py-2 text-xs font-medium text-[#f5eff1] transition-colors duration-150 hover:border-[#f2b6c6]/45 hover:bg-[#262129] disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-[#b8adb2] transition-colors duration-150 hover:bg-[#f2b6c6]/8 hover:text-[#f5eff1] disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function ModuleHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#f2b6c6]/12 pb-5">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f5eff1]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#a89da2]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LineTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex items-center gap-5 overflow-x-auto border-b border-[#f2b6c6]/12"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap pb-2.5 pt-1 text-xs font-medium transition-colors duration-150 ${
              isActive ? 'text-[#f8cfd9]' : 'text-[#8a7f85] hover:text-[#f5eff1]'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="ml-1.5 font-mono text-[11px] tabular-nums text-[#8a7f85]">
                {tab.count}
              </span>
            )}
            <span
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-[#f2b6c6] transition-opacity duration-150 ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#f2b6c6]/20 bg-[#171418]/60 px-6 py-14 text-center">
      <h3 className="font-display text-base font-medium text-[#f5eff1]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#9f9398]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09070a]/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-lg border border-[#f2b6c6]/24 bg-[#171418]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#f2b6c6]/12 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#f5eff1]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#9f9398]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="cursor-pointer rounded p-1 text-[#9f9398] transition-colors hover:bg-[#f2b6c6]/10 hover:text-[#f5eff1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
