import { ArrowRight, Inbox, PackageCheck } from 'lucide-react';
import type { CognitoUser, Pin, Task, TaskFilter } from '../types';
import { Badge, statusToBadgeTone } from './ui/Badge';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { TaskListSkeleton } from './ui/Skeleton';

interface TaskListProps {
  tasks: Task[];
  pins: Pin[];
  user: CognitoUser;
  filter: TaskFilter;
  loading: boolean;
  busyTaskIds: Record<string, boolean>;
  onSelectPin: (pinID: string) => void;
  onFocusTask: (taskID: string | null) => void;
  onClaimTask: (task: Task) => void;
  onMarkPickedUp: (task: Task) => void;
  onRequestDeliver: (task: Task) => void;
  onSwitchFilter: (filter: TaskFilter) => void;
  onCreateTask?: () => void;
}

export function TaskList({
  tasks,
  pins,
  user,
  filter,
  loading,
  busyTaskIds,
  onSelectPin,
  onFocusTask,
  onClaimTask,
  onMarkPickedUp,
  onRequestDeliver,
  onSwitchFilter,
  onCreateTask,
}: TaskListProps) {
  if (loading) {
    return <TaskListSkeleton />;
  }

  if (tasks.length === 0) {
    if (filter === 'open') {
      return (
        <EmptyState
          icon={<Inbox className="w-5 h-5" aria-hidden="true" />}
          title="No open tasks right now"
          description={
            user.role === 'coordinator'
              ? 'All blanket runs are either claimed or completed. Dispatch a new run when supply arrives.'
              : 'Every open delivery has been claimed. Check your active runs or wait for new dispatches.'
          }
          actionLabel={
            user.role === 'coordinator' && onCreateTask
              ? 'Create task'
              : 'View my deliveries'
          }
          onAction={
            user.role === 'coordinator' && onCreateTask
              ? onCreateTask
              : () => onSwitchFilter('mine')
          }
        />
      );
    }

    if (filter === 'mine') {
      return (
        <EmptyState
          icon={<PackageCheck className="w-5 h-5" aria-hidden="true" />}
          title="No active deliveries"
          description="Claim an open task to see pickup and drop-off actions here."
          actionLabel="Browse open tasks"
          onAction={() => onSwitchFilter('open')}
        />
      );
    }

    if (filter === 'delivered') {
      return (
        <EmptyState
          icon={<PackageCheck className="w-5 h-5" aria-hidden="true" />}
          title="No delivered runs yet"
          description="Completed deliveries will appear here once volunteers confirm drop-off."
        />
      );
    }

    return (
      <EmptyState
        icon={<Inbox className="w-5 h-5" aria-hidden="true" />}
        title="No delivery tasks yet"
        description="Add a supply point and a need point, then create the first blanket run."
        actionLabel={user.role === 'coordinator' ? 'Create task' : undefined}
        onAction={onCreateTask}
      />
    );
  }

  const pinByID = new Map(pins.map((p) => [p.pinID, p]));

  return (
    <ul className="divide-y divide-[var(--border)]" aria-label="Delivery tasks">
      {tasks.map((task, index) => {
        const supplyPin = pinByID.get(task.supplyPinId);
        const needPin = pinByID.get(task.needPinId);
        const isBusy = Boolean(busyTaskIds[task.taskID]);
        const isMine = task.claimedBy === user.sub;
        const hasTaskID = Boolean(task.taskID);
        const focusTaskID = task.taskID || null;

        return (
          <li
            key={task.taskID || `task-missing-id-${index}`}
            className="py-3.5 first:pt-1 last:pb-2 space-y-2.5"
            onMouseEnter={() => onFocusTask(focusTaskID)}
            onMouseLeave={() => onFocusTask(null)}
            onFocus={() => onFocusTask(focusTaskID)}
            onBlur={() => onFocusTask(null)}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  {task.taskID || 'Unknown task'}
                </span>
                <span className="text-[var(--border-strong)]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap">
                  {task.quantity} blankets
                </span>
              </div>
              <Badge tone={statusToBadgeTone(task.status)} />
            </div>

            <div className="space-y-1 text-sm leading-snug">
              <div className="flex items-start gap-1.5 min-w-0">
                <span className="text-xs font-medium text-[var(--ink-muted)] w-9 shrink-0 pt-0.5">
                  From
                </span>
                <button
                  type="button"
                  onClick={() => supplyPin && onSelectPin(supplyPin.pinID)}
                  className="text-left text-[var(--primary)] hover:underline font-medium min-w-0 break-words cursor-pointer"
                >
                  {supplyPin ? supplyPin.name : task.supplyPinId || 'Unknown supply point'}
                </button>
              </div>
              <div className="flex items-start gap-1.5 min-w-0">
                <span className="text-xs font-medium text-[var(--ink-muted)] w-9 shrink-0 pt-0.5">
                  To
                </span>
                <button
                  type="button"
                  onClick={() => needPin && onSelectPin(needPin.pinID)}
                  className="text-left text-[var(--ink)] hover:text-[var(--accent-ink)] hover:underline font-medium min-w-0 break-words cursor-pointer"
                >
                  {needPin ? needPin.name : task.needPinId || 'Unknown need point'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="text-xs text-[var(--ink-muted)] truncate min-w-0">
                {task.claimedBy
                  ? isMine
                    ? 'Assigned to you'
                    : 'Assigned to another volunteer'
                  : 'Awaiting volunteer'}
              </span>

              {hasTaskID && user.role === 'volunteer' && task.status === 'OPEN' && (
                <Button
                  size="sm"
                  variant="primary"
                  loading={isBusy}
                  loadingLabel="Claiming..."
                  onClick={() => onClaimTask(task)}
                  aria-label={`Claim task ${task.taskID} for ${task.quantity} blankets`}
                >
                  <span>Claim</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                </Button>
              )}

              {hasTaskID && user.role === 'volunteer' && isMine && task.status === 'CLAIMED' && (
                <Button
                  size="sm"
                  variant="accent"
                  loading={isBusy}
                  loadingLabel="Updating..."
                  onClick={() => onMarkPickedUp(task)}
                  aria-label={`Mark task ${task.taskID} as picked up`}
                >
                  Picked up
                </Button>
              )}

              {hasTaskID && user.role === 'volunteer' && isMine && task.status === 'PICKED_UP' && (
                <Button
                  size="sm"
                  variant="primary"
                  loading={isBusy}
                  loadingLabel="Saving..."
                  onClick={() => onRequestDeliver(task)}
                  aria-label={`Mark task ${task.taskID} as delivered`}
                >
                  Delivered
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
