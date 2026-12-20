import type { ReactNode } from 'react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center">
      {icon && (
        <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] mb-3">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-[var(--ink)]">
        {title}
      </h3>
      <p className="text-sm text-[var(--ink-secondary)] mt-1 max-w-[34ch] leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
