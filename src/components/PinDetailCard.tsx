import { ArrowLeft, MapPin } from 'lucide-react';
import { formatCoords } from '../rules';
import type { CognitoUser, Pin, Task } from '../types';
import { Badge, pinTypeToBadgeTone, statusToBadgeTone } from './ui/Badge';
import { Button } from './ui/Button';

interface PinDetailCardProps {
  pin: Pin;
  pins: Pin[];
  tasks: Task[];
  user: CognitoUser;
  onBack: () => void;
  onDispatchFromPin: (pin: Pin) => void;
}

export function PinDetailCard({
  pin,
  pins,
  tasks,
  user,
  onBack,
  onDispatchFromPin,
}: PinDetailCardProps) {
  const linkedTasks = tasks.filter(
    (t) => t.supplyPinId === pin.pinID || t.needPinId === pin.pinID
  );
  const pinByID = new Map(pins.map((p) => [p.pinID, p]));

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to tasks
      </button>

      <div className="space-y-2 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center justify-between gap-2">
          <Badge tone={pinTypeToBadgeTone(pin.type)} />
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {pin.pinID}
          </span>
        </div>

        <h2 className="font-display text-lg font-semibold text-[var(--ink)] leading-snug break-words">
          {pin.name}
        </h2>

        <p className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{formatCoords(pin.lat, pin.lng)}</span>
        </p>

        <div className="pt-2">
          <div>
            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
              {pin.type === 'SUPPLY' ? 'On hand' : 'Remaining need'}
            </div>
            <div className="font-mono text-xl font-semibold text-[var(--ink)] tabular-nums mt-0.5">
              {pin.quantity}
              <span className="text-xs font-sans font-normal text-[var(--ink-muted)] ml-1">
                blankets
              </span>
            </div>
          </div>
        </div>

        {user.role === 'coordinator' &&
          pin.quantity > 0 && (
            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => onDispatchFromPin(pin)}
              >
                {pin.type === 'SUPPLY'
                  ? 'Create task from this depot'
                  : 'Dispatch blankets here'}
              </Button>
            </div>
          )}
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[var(--ink)]">
          Linked tasks ({linkedTasks.length})
        </h3>
        {linkedTasks.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            No delivery runs are attached to this point yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {linkedTasks.map((task, index) => {
              const other = pinByID.get(
                pin.type === 'SUPPLY' ? task.needPinId : task.supplyPinId
              );
              return (
                <li key={task.taskID || `linked-task-${index}`} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[var(--ink)] tabular-nums">
                      {task.taskID || 'Unknown task'} · {task.quantity} blankets
                    </span>
                    <Badge tone={statusToBadgeTone(task.status)} />
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] break-words">
                    {pin.type === 'SUPPLY' ? 'To ' : 'From '}
                    {other?.name ?? (pin.type === 'SUPPLY' ? task.needPinId : task.supplyPinId)}
                    {task.claimedBy
                      ? ` · ${task.claimedBy === user.sub ? 'You' : 'Assigned volunteer'}`
                      : ''}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
