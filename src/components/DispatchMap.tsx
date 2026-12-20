import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { Crosshair } from 'lucide-react';
import type { Pin, PinType, Task } from '../types';
import { MapPanelSkeleton } from './ui/Skeleton';

const CHENNAI_CENTER: [number, number] = [12.9716, 80.195];

interface DispatchMapProps {
  pins: Pin[];
  tasks: Task[];
  selectedPinID: string | null;
  focusedTaskID: string | null;
  loading: boolean;
  pickingLocation: boolean;
  draftCoords: { lat: number; lng: number } | null;
  draftPinType: PinType;
  panelOpenKey: string;
  onSelectPin: (pinID: string) => void;
  onPickCoords: (lat: number, lng: number) => void;
}

function buildPinIcon(pin: Pin, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 40 : 34;
  const half = size / 2;

  const ring = isSelected
    ? `<circle cx="${half}" cy="${half}" r="${half - 1.5}" fill="none" stroke="#1E2424" stroke-width="1.5" stroke-dasharray="3 2.5" opacity="0.85" />`
    : '';

  if (pin.type === 'SUPPLY') {
    const html = `
      <div class="blanket-pin-marker ${isSelected ? 'blanket-pin-marker--selected' : ''}" style="width:${size}px;height:${size}px">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
          ${ring}
          <circle cx="${half}" cy="${half}" r="12" fill="#0F5C5C" stroke="#FAF8F4" stroke-width="2" />
          <path d="M${half} ${half - 5.2}v10.4M${half - 5.2} ${half}h10.4" stroke="#FAF8F4" stroke-width="2.4" stroke-linecap="round" />
        </svg>
      </div>
    `;
    return L.divIcon({
      className: 'blanket-pin-icon',
      html,
      iconSize: [size, size],
      iconAnchor: [half, half],
      tooltipAnchor: [0, -half + 2],
    });
  }

  // NEED pin: marigold triangle outline with exclamation mark
  const triTopY = half - 12;
  const triBotY = half + 10;
  const triLeftX = half - 12.5;
  const triRightX = half + 12.5;

  const html = `
    <div class="blanket-pin-marker ${isSelected ? 'blanket-pin-marker--selected' : ''}" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
        ${ring}
        <polygon points="${half},${triTopY} ${triRightX},${triBotY} ${triLeftX},${triBotY}" fill="#FAF8F4" stroke="#C97E0A" stroke-width="2.6" stroke-linejoin="round" />
        <path d="M${half} ${half - 4.2}v6.2" stroke="#8F5500" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="${half}" cy="${half + 5.6}" r="1.45" fill="#8F5500" />
      </svg>
    </div>
  `;
  return L.divIcon({
    className: 'blanket-pin-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [half, half],
    tooltipAnchor: [0, -half + 2],
  });
}

function buildDraftIcon(type: PinType): L.DivIcon {
  const stroke = type === 'SUPPLY' ? '#0F5C5C' : '#C97E0A';
  const fill = type === 'SUPPLY' ? '#E6F2F2' : '#FDF4E3';
  const html = `
    <div class="blanket-pin-marker" style="width:38px;height:38px">
      <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
        <circle cx="19" cy="19" r="16" fill="${fill}" fill-opacity="0.72" stroke="${stroke}" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="19" cy="19" r="4" fill="${stroke}" />
      </svg>
    </div>
  `;
  return L.divIcon({
    className: 'blanket-pin-icon',
    html,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

function MapClickListener({
  enabled,
  onPickCoords,
}: {
  enabled: boolean;
  onPickCoords: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      if (!enabled) return;
      onPickCoords(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapController({
  pins,
  selectedPin,
  panelOpenKey,
}: {
  pins: Pin[];
  selectedPin: Pin | undefined;
  panelOpenKey: string;
}) {
  const map = useMap();
  const hasFittedRef = useMemo(() => ({ current: false }), []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [map, panelOpenKey]);

  useEffect(() => {
    if (hasFittedRef.current || pins.length === 0 || selectedPin) return;
    hasFittedRef.current = true;
    const bounds = L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, {
      paddingTopLeft: [44, 44],
      paddingBottomRight: [44, 100],
      maxZoom: 13,
      animate: false,
    });
  }, [map, pins, selectedPin, hasFittedRef]);

  useEffect(() => {
    if (!selectedPin) return;
    map.panTo([selectedPin.lat, selectedPin.lng], {
      animate: true,
      duration: 0.35,
    });
  }, [map, selectedPin]);

  return null;
}

export function DispatchMap({
  pins,
  tasks,
  selectedPinID,
  focusedTaskID,
  loading,
  pickingLocation,
  draftCoords,
  draftPinType,
  panelOpenKey,
  onSelectPin,
  onPickCoords,
}: DispatchMapProps) {
  const pinMap = useMemo(() => {
    const map = new Map<string, Pin>();
    for (const p of pins) map.set(p.pinID, p);
    return map;
  }, [pins]);

  const selectedPin = selectedPinID ? pinMap.get(selectedPinID) : undefined;

  const supplyCount = pins.filter((p) => p.type === 'SUPPLY').length;
  const needCount = pins.filter((p) => p.type === 'NEED').length;

  const activeRouteLines = useMemo(() => {
    const lines: Array<{ taskID: string; positions: [number, number][]; highlighted: boolean }> = [];
    for (const task of tasks) {
      if (task.status === 'DELIVERED' && task.taskID !== focusedTaskID) continue;
      const supply = pinMap.get(task.supplyPinId);
      const need = pinMap.get(task.needPinId);
      if (!supply || !need) continue;

      const highlighted =
        task.taskID === focusedTaskID ||
        (selectedPinID !== null &&
          (task.supplyPinId === selectedPinID || task.needPinId === selectedPinID));

      if (highlighted || task.status !== 'DELIVERED') {
        lines.push({
          taskID: task.taskID,
          positions: [
            [supply.lat, supply.lng],
            [need.lat, need.lng],
          ],
          highlighted,
        });
      }
    }
    return lines;
  }, [tasks, pinMap, focusedTaskID, selectedPinID]);

  const draftIcon = useMemo(() => buildDraftIcon(draftPinType), [draftPinType]);

  return (
    <div
      className={[
        'relative h-full w-full overflow-hidden',
        pickingLocation ? 'dispatch-map--picking' : '',
      ].join(' ')}
      data-testid="dispatch-map-container"
    >
      <MapContainer
        center={CHENNAI_CENTER}
        zoom={12}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
      >
        <ZoomControl position="topright" />
        <TileLayer
          className="dispatch-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickListener enabled={pickingLocation} onPickCoords={onPickCoords} />
        <MapController pins={pins} selectedPin={selectedPin} panelOpenKey={panelOpenKey} />

        {activeRouteLines.map((line, index) => (
          <Polyline
            key={line.taskID || `task-route-${index}`}
            positions={line.positions}
            pathOptions={{
              color: line.highlighted ? '#0F5C5C' : '#5C6767',
              weight: line.highlighted ? 2.8 : 1.4,
              opacity: line.highlighted ? 0.85 : 0.3,
              dashArray: line.highlighted ? '6 5' : '4 6',
            }}
          />
        ))}

        {pins.map((pin) => {
          const isSelected = pin.pinID === selectedPinID;
          return (
            <Marker
              key={pin.pinID}
              position={[pin.lat, pin.lng]}
              icon={buildPinIcon(pin, isSelected)}
              zIndexOffset={isSelected ? 500 : pin.type === 'NEED' ? 120 : 100}
              eventHandlers={{
                click: () => onSelectPin(pin.pinID),
              }}
              keyboard
              title={`${pin.type === 'SUPPLY' ? 'Supply' : 'Need'}: ${pin.name} (${pin.quantity} blankets)`}
            >
              <Tooltip direction="top" offset={[0, -6]} opacity={0.98}>
                <div className="text-xs leading-snug max-w-[220px] whitespace-normal">
                  <div className="font-semibold text-[#1E2424]">{pin.name}</div>
                  <div className="font-mono text-[11px] text-[#4A5555] tabular-nums mt-0.5">
                    {pin.type === 'SUPPLY' ? 'Supply' : 'Need'} · {pin.quantity} blankets
                  </div>
                </div>
              </Tooltip>
            </Marker>
          );
        })}

        {pickingLocation && draftCoords && (
          <Marker
            position={[draftCoords.lat, draftCoords.lng]}
            icon={draftIcon}
            interactive={false}
            zIndexOffset={600}
          />
        )}
      </MapContainer>

      {pickingLocation && (
        <div
          role="status"
          className="absolute top-3 left-3 right-14 sm:right-auto z-[450] bg-[var(--primary)] text-white px-3.5 py-2 rounded-[8px] shadow-[var(--shadow-float)] flex items-center gap-2 text-xs font-medium max-w-[340px]"
        >
          <Crosshair className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="leading-snug">
            Click anywhere on the Chennai map to place the new pin.
          </span>
        </div>
      )}

      {/* Map legend clear of desktop bottom-left and tucked cleanly above collapsed mobile sheet */}
      <aside
        aria-label="Map legend"
        className="flex absolute bottom-[88px] sm:bottom-5 left-3 sm:left-4 z-[450] bg-[var(--surface)]/95 backdrop-blur-[4px] border border-[var(--border)] rounded-[8px] px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-[var(--shadow-float)] items-center gap-3 sm:gap-4 text-xs text-[var(--ink)]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <svg width="20" height="20" viewBox="0 0 28 28" aria-hidden="true">
            <circle cx="14" cy="14" r="11" fill="#0F5C5C" />
            <path
              d="M14 9v10M9 14h10"
              stroke="#FAF8F4"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <span>
            Supply <span className="font-mono text-[var(--ink-muted)] tabular-nums">({supplyCount})</span>
          </span>
        </div>
        <span className="h-4 w-px bg-[var(--border)]" aria-hidden="true" />
        <div className="flex items-center gap-2 whitespace-nowrap">
          <svg width="20" height="20" viewBox="0 0 28 28" aria-hidden="true">
            <polygon
              points="14,3 25.5,24 2.5,24"
              fill="#FAF8F4"
              stroke="#C97E0A"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M14 10v6.5"
              stroke="#8F5500"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="14" cy="20" r="1.4" fill="#8F5500" />
          </svg>
          <span>
            Need <span className="font-mono text-[var(--ink-muted)] tabular-nums">({needCount})</span>
          </span>
        </div>
      </aside>

      {loading && <MapPanelSkeleton />}
    </div>
  );
}
