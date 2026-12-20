import type { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: PanelProps) {
  return (
    <section
      className={[
        'bg-[var(--surface)] border border-[var(--border)] rounded-[10px] p-4',
        className,
      ].join(' ')}
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title && (
              <h3 className="font-display text-base font-semibold text-[var(--ink)] leading-snug">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
