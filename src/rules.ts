import type {
  CreatePinInput,
  CreateTaskInput,
  PanelView,
  Pin,
  Task,
  TaskFilter,
  TaskStatus,
  UserRole,
} from './types';

export const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  OPEN: ['CLAIMED'],
  CLAIMED: ['PICKED_UP'],
  PICKED_UP: ['DELIVERED'],
  DELIVERED: [],
};

export function canTransitionStatus(
  from: TaskStatus,
  to: TaskStatus
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function validateCreatePin(input: CreatePinInput): string | null {
  const trimmedName = input.name.trim();
  if (trimmedName.length < 3) {
    return 'Enter a location name of at least 3 characters.';
  }
  if (trimmedName.length > 90) {
    return 'Keep the location name under 90 characters.';
  }
  if (!Number.isFinite(input.lat) || !Number.isFinite(input.lng)) {
    return 'Click the map or enter valid coordinates for this point.';
  }
  if (input.lat < 12.6 || input.lat > 13.4 || input.lng < 79.9 || input.lng > 80.4) {
    return 'Coordinates must fall within the Greater Chennai area.';
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    return 'Quantity must be a whole number of at least 1 blanket.';
  }
  if (input.quantity > 5000) {
    return 'Quantity cannot exceed 5,000 blankets per pin.';
  }
  return null;
}

export function validateCreateTask(
  input: CreateTaskInput,
  pins: Pin[]
): string | null {
  if (!input.supplyPinId) {
    return 'Select a supply point.';
  }
  if (!input.needPinId) {
    return 'Select a need point.';
  }
  const supplyPin = pins.find((p) => p.pinID === input.supplyPinId);
  const needPin = pins.find((p) => p.pinID === input.needPinId);

  if (!supplyPin || supplyPin.type !== 'SUPPLY') {
    return 'Selected supply point could not be found.';
  }
  if (!needPin || needPin.type !== 'NEED') {
    return 'Selected need point could not be found.';
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    return 'Enter a whole number of at least 1 blanket.';
  }

  if (input.quantity > supplyPin.quantity) {
    return `Supply shortfall: ${supplyPin.name} only holds ${supplyPin.quantity} blankets.`;
  }
  if (needPin.quantity === 0) {
    return `${needPin.name} currently has no remaining blanket need.`;
  }

  return null;
}

/**
 * Applies a completed delivery transition to the need pin without mutating inputs.
 */
export function applyDeliveryToPins(
  pins: Pin[],
  task: Task
): Pin[] {
  return pins.map((pin) => {
    if (pin.pinID === task.needPinId) {
      return {
        ...pin,
        quantity: Math.max(0, pin.quantity - task.quantity),
      };
    }
    return pin;
  });
}

export function filterTasksForView(
  tasks: Task[],
  filter: TaskFilter,
  userSub: string
): Task[] {
  switch (filter) {
    case 'open':
      return tasks.filter((t) => t.status === 'OPEN');
    case 'mine':
      return tasks.filter((t) => t.claimedBy === userSub);
    case 'delivered':
      return tasks.filter((t) => t.status === 'DELIVERED');
    case 'all':
    default:
      return tasks;
  }
}

export interface WorkspaceStats {
  supplyBlankets: number;
  needBlankets: number;
  openTasks: number;
  inTransitTasks: number;
  deliveredBlankets: number;
}

export function computeWorkspaceStats(
  pins: Pin[],
  tasks: Task[]
): WorkspaceStats {
  let supplyBlankets = 0;
  let needBlankets = 0;
  for (const pin of pins) {
    if (pin.type === 'SUPPLY') supplyBlankets += pin.quantity;
    else needBlankets += pin.quantity;
  }

  let openTasks = 0;
  let inTransitTasks = 0;
  let deliveredBlankets = 0;
  for (const task of tasks) {
    if (task.status === 'OPEN') openTasks += 1;
    else if (task.status === 'CLAIMED' || task.status === 'PICKED_UP') {
      inTransitTasks += 1;
    } else if (task.status === 'DELIVERED') {
      deliveredBlankets += task.quantity;
    }
  }

  return {
    supplyBlankets,
    needBlankets,
    openTasks,
    inTransitTasks,
    deliveredBlankets,
  };
}

export interface UrlWorkspaceState {
  pinID: string | null;
  filter: TaskFilter;
  view: PanelView;
}

const VALID_FILTERS: TaskFilter[] = ['all', 'open', 'mine', 'delivered'];
const VALID_VIEWS: PanelView[] = ['tasks', 'add-pin', 'new-task', 'pin-detail'];

export function parseWorkspaceSearchParams(
  search: string,
  role: UserRole
): UrlWorkspaceState {
  const params = new URLSearchParams(search);
  const rawFilter = params.get('filter') as TaskFilter | null;
  const rawView = params.get('view') as PanelView | null;
  const pinID = params.get('pinID') || params.get('pin') || null;

  const defaultFilter: TaskFilter = role === 'volunteer' ? 'open' : 'all';
  let filter =
    rawFilter && VALID_FILTERS.includes(rawFilter) ? rawFilter : defaultFilter;

  // Volunteers use Open / Mine / Delivered tabs instead of All
  if (role === 'volunteer' && filter === 'all') {
    filter = 'open';
  }

  let view: PanelView =
    rawView && VALID_VIEWS.includes(rawView) ? rawView : 'tasks';

  // Volunteers cannot open coordinator creation views
  if (role === 'volunteer' && (view === 'add-pin' || view === 'new-task')) {
    view = pinID ? 'pin-detail' : 'tasks';
  }
  if (view === 'pin-detail' && !pinID) {
    view = 'tasks';
  }

  return { pinID, filter, view };
}

export function buildWorkspaceSearchParams(
  state: UrlWorkspaceState
): string {
  const params = new URLSearchParams();
  if (state.pinID) params.set('pinID', state.pinID);
  if (state.filter) params.set('filter', state.filter);
  if (state.view && state.view !== 'tasks') params.set('view', state.view);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;
}
