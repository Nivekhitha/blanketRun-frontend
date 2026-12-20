interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        'rounded-[6px] bg-[var(--surface-subtle)] animate-skeleton',
        className,
      ].join(' ')}
    />
  );
}

export function TaskListSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading tasks" role="status">
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="border-b border-[var(--border)] pb-4 pt-1 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-3.5 w-3/5" />
          <div className="flex items-center justify-between pt-1">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MapPanelSkeleton() {
  return (
    <div
      className="absolute inset-0 z-[500] bg-[var(--canvas)]/78 backdrop-blur-[2px] flex items-center justify-center p-6 pointer-events-none"
      role="status"
      aria-label="Loading Chennai dispatch map"
    >
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[10px] px-5 py-4 w-full max-w-xs space-y-3 shadow-[var(--shadow-float)]">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-52" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    </div>
  );
}
