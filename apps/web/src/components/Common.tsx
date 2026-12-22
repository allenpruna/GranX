import { Fragment, ReactNode } from 'react';

export function Skeleton({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`animate-pulse rounded-xl bg-brand-panel border border-brand-border ${className}`}>
      {children}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 rounded-full border border-brand-border bg-brand-black/40 px-6 py-3 text-sm text-brand-muted">
        ∅
      </div>
      <h3 className="text-lg font-semibold text-brand-text">{title}</h3>
      {description && <p className="mt-2 text-brand-muted max-w-xs">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SectionTitle({ title, subtitle, link }: { title: string; subtitle?: string; link?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold text-brand-text tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-brand-muted">{subtitle}</p>}
      </div>
      {link && <div className="flex items-center gap-2">{link}</div>}
    </div>
  );
}
