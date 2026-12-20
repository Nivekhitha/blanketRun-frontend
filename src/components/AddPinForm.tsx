import { useState, type FormEvent } from 'react';
import { AlertCircle, Crosshair } from 'lucide-react';
import { validateCreatePin } from '../rules';
import type { CreatePinInput, PinType } from '../types';
import { Button } from './ui/Button';

interface AddPinFormProps {
  draftType: PinType;
  draftCoords: { lat: number; lng: number } | null;
  saving: boolean;
  onDraftTypeChange: (type: PinType) => void;
  onDraftCoordsChange: (coords: { lat: number; lng: number }) => void;
  onSubmit: (input: CreatePinInput) => Promise<void>;
  onCancel: () => void;
}

export function AddPinForm({
  draftType,
  draftCoords,
  saving,
  onDraftTypeChange,
  onDraftCoordsChange,
  onSubmit,
  onCancel,
}: AddPinFormProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('25');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedQty = Number.parseInt(quantity, 10);
    const input: CreatePinInput = {
      type: draftType,
      name: name.trim(),
      lat: draftCoords?.lat ?? Number.NaN,
      lng: draftCoords?.lng ?? Number.NaN,
      quantity: parsedQty,
    };

    const validationError = validateCreatePin(input);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    try {
      await onSubmit(input);
      setName('');
      setQuantity('25');
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Could not save pin.'
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
          Add map point
        </h2>
        <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
          Click the Chennai map to set the pin location, or enter coordinates below.
        </p>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium text-[var(--ink)]">Point type</legend>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onDraftTypeChange('SUPPLY')}
            aria-pressed={draftType === 'SUPPLY'}
            className={[
              'min-h-[42px] px-3 py-2 rounded-[6px] border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer',
              draftType === 'SUPPLY'
                ? 'bg-[var(--primary-tint)] border-[var(--primary)] text-[var(--primary)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]',
            ].join(' ')}
          >
            <svg width="16" height="16" viewBox="0 0 28 28" aria-hidden="true">
              <circle cx="14" cy="14" r="11" fill="#0F5C5C" />
              <path
                d="M14 9v10M9 14h10"
                stroke="#FAF8F4"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
            <span>Supply</span>
          </button>

          <button
            type="button"
            onClick={() => onDraftTypeChange('NEED')}
            aria-pressed={draftType === 'NEED'}
            className={[
              'min-h-[42px] px-3 py-2 rounded-[6px] border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer',
              draftType === 'NEED'
                ? 'bg-[var(--accent-tint)] border-[var(--accent)] text-[var(--accent-ink)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]',
            ].join(' ')}
          >
            <svg width="16" height="16" viewBox="0 0 28 28" aria-hidden="true">
              <polygon
                points="14,3 25.5,24 2.5,24"
                fill="#FAF8F4"
                stroke="#C97E0A"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M14 10v6.5"
                stroke="#8F5500"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="14" cy="20" r="1.5" fill="#8F5500" />
            </svg>
            <span>Need</span>
          </button>
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor="pin-name" className="block text-xs font-medium text-[var(--ink)]">
          Location name
        </label>
        <input
          id="pin-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder={
            draftType === 'SUPPLY'
              ? 'e.g. Velachery School Storage Room'
              : 'e.g. Mylapore Tank Night Shelter'
          }
          className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="pin-quantity" className="block text-xs font-medium text-[var(--ink)]">
          {draftType === 'SUPPLY' ? 'Blankets in stock' : 'Blankets needed'}
        </label>
        <input
          id="pin-quantity"
          type="number"
          min={1}
          max={5000}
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

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--ink)]">Map coordinates</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--primary)]">
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            Click map to pick
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="pin-lat" className="sr-only">
              Latitude
            </label>
            <input
              id="pin-lat"
              type="number"
              step="0.0001"
              value={draftCoords ? draftCoords.lat.toFixed(5) : ''}
              placeholder="Lat (12.9716)"
              onChange={(e) => {
                const nextLat = Number.parseFloat(e.target.value);
                if (Number.isFinite(nextLat)) {
                  onDraftCoordsChange({
                    lat: nextLat,
                    lng: draftCoords?.lng ?? 80.2206,
                  });
                }
              }}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] font-mono text-xs tabular-nums text-[var(--ink)]"
            />
          </div>
          <div>
            <label htmlFor="pin-lng" className="sr-only">
              Longitude
            </label>
            <input
              id="pin-lng"
              type="number"
              step="0.0001"
              value={draftCoords ? draftCoords.lng.toFixed(5) : ''}
              placeholder="Lng (80.2206)"
              onChange={(e) => {
                const nextLng = Number.parseFloat(e.target.value);
                if (Number.isFinite(nextLng)) {
                  onDraftCoordsChange({
                    lat: draftCoords?.lat ?? 12.9716,
                    lng: nextLng,
                  });
                }
              }}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] font-mono text-xs tabular-nums text-[var(--ink)]"
            />
          </div>
        </div>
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
          loadingLabel="Saving pin..."
        >
          Save pin
        </Button>
      </div>
    </form>
  );
}
