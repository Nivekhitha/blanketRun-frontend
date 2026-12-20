import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { validateCreateTask } from '../rules';
import type { CreateTaskInput, Pin } from '../types';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';

interface CreateTaskFormProps {
  pins: Pin[];
  initialSupplyPinID?: string;
  initialNeedPinID?: string;
  saving: boolean;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  onCancel: () => void;
  onJumpToAddPin: () => void;
}

export function CreateTaskForm({
  pins,
  initialSupplyPinID,
  initialNeedPinID,
  saving,
  onSubmit,
  onCancel,
  onJumpToAddPin,
}: CreateTaskFormProps) {
  const supplyPins = useMemo(() => pins.filter((p) => p.type === 'SUPPLY'), [pins]);
  const needPins = useMemo(
    () => pins.filter((p) => p.type === 'NEED' && p.quantity > 0),
    [pins]
  );

  const [supplyPinId, setSupplyPinId] = useState(
    initialSupplyPinID && supplyPins.some((p) => p.pinID === initialSupplyPinID)
      ? initialSupplyPinID
      : (supplyPins[0]?.pinID ?? '')
  );
  const [needPinId, setNeedPinId] = useState(
    initialNeedPinID && needPins.some((p) => p.pinID === initialNeedPinID)
      ? initialNeedPinID
      : (needPins[0]?.pinID ?? '')
  );
  const [quantity, setQuantity] = useState('10');
  const [error, setError] = useState<string | null>(null);

  const selectedSupply = supplyPins.find((p) => p.pinID === supplyPinId);
  const selectedNeed = needPins.find((p) => p.pinID === needPinId);

  if (supplyPins.length === 0 || needPins.length === 0) {
    return (
      <EmptyState
        title="Add pins before dispatching"
        description={
          supplyPins.length === 0
            ? 'You need at least one supply point with blankets before creating a delivery task.'
            : 'All need points are currently fulfilled. Add a new need point on the map.'
        }
        actionLabel="Add map point"
        onAction={onJumpToAddPin}
      />
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedQty = Number(quantity);
    const input: CreateTaskInput = {
      supplyPinId,
      needPinId,
      quantity: parsedQty,
    };

    const validationError = validateCreateTask(input, pins);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    try {
      await onSubmit(input);
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Could not create task.'
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
          Create delivery task
        </h2>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Match available blankets from a depot to a shelter need point.
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="task-supply" className="block text-xs font-medium text-[var(--ink)]">
          Supply point (pickup)
        </label>
        <select
          id="task-supply"
          value={supplyPinId}
          onChange={(e) => {
            setSupplyPinId(e.target.value);
            if (error) setError(null);
          }}
          className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--ink)]"
        >
          {supplyPins.map((pin) => {
            return (
              <option key={pin.pinID} value={pin.pinID}>
                {pin.name} ({pin.quantity} in stock)
              </option>
            );
          })}
        </select>
        {selectedSupply && (
          <p className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
            {selectedSupply.quantity} blankets in stock at {selectedSupply.pinID}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="task-need" className="block text-xs font-medium text-[var(--ink)]">
          Need point (drop-off)
        </label>
        <select
          id="task-need"
          value={needPinId}
          onChange={(e) => {
            setNeedPinId(e.target.value);
            if (error) setError(null);
          }}
          className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--ink)]"
        >
          {needPins.map((pin) => (
            <option key={pin.pinID} value={pin.pinID}>
              {pin.name} (needs {pin.quantity})
            </option>
          ))}
        </select>
        {selectedNeed && (
          <p className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
            {selectedNeed.quantity} blankets remaining at {selectedNeed.pinID}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="task-qty" className="block text-xs font-medium text-[var(--ink)]">
          Quantity to dispatch (blankets)
        </label>
        <input
          id="task-qty"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          value={quantity}
          onChange={(e) => {
            setQuantity(e.target.value);
            if (error) setError(null);
          }}
          className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-sm tabular-nums text-[var(--ink)]"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-[6px] bg-[var(--danger-tint)] border border-[#E4B3AF] text-xs text-[var(--danger)] flex items-start gap-2 leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={saving}
          loadingLabel="Creating task..."
        >
          Create task
        </Button>
      </div>
    </form>
  );
}
