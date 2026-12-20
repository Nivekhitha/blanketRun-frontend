import {
  DispatchApiError,
  type ApiErrorCode,
  type CreatePinInput,
  type CreateTaskInput,
  type Pin,
  type Task,
  type TaskStatus,
} from './types';

const API_URL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const TASK_STATUSES: TaskStatus[] = ['OPEN', 'CLAIMED', 'PICKED_UP', 'DELIVERED'];

let activeIdToken: string | null = null;

export function setApiSession(idToken: string | null): void {
  activeIdToken = idToken;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function errorCodeForStatus(status: number): ApiErrorCode {
  if (status === 409) return 'CONFLICT';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400 || status === 422) return 'VALIDATION';
  return 'NETWORK';
}

function serverMessageFrom(payload: unknown): string | undefined {
  if (isRecord(payload) && typeof payload.message === 'string') {
    return payload.message;
  }
  return undefined;
}

async function requestApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_URL) {
    throw new DispatchApiError('VITE_API_URL is not configured.', 500, 'NETWORK');
  }

  const method = (options.method ?? 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  if (method === 'POST') {
    headers.set('Content-Type', 'application/json');
  }
  if (activeIdToken) {
    headers.set('Authorization', `Bearer ${activeIdToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new DispatchApiError(
      'Unable to reach the dispatch API. Check your connection and try again.',
      0,
      'NETWORK'
    );
  }

  const responseText = await response.text();
  let payload: unknown;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new DispatchApiError(
          'The dispatch API returned invalid JSON.',
          response.status,
          'NETWORK'
        );
      }
      payload = responseText;
    }
  }

  if (!response.ok) {
    const serverMessage = serverMessageFrom(payload);
    const message =
      response.status === 401
        ? 'Session expired, sign in again.'
        : response.status === 403
          ? 'Not allowed for your role.'
          : serverMessage ?? `Dispatch API request failed (${response.status}).`;
    throw new DispatchApiError(
      message,
      response.status,
      errorCodeForStatus(response.status),
      serverMessage
    );
  }
  if (payload === undefined) {
    throw new DispatchApiError(
      'The dispatch API returned an empty response.',
      response.status,
      'NETWORK'
    );
  }
  return payload as T;
}

function normalizeTask(value: unknown, index: number): Task {
  if (!isRecord(value)) {
    throw new DispatchApiError(
      `The dispatch API returned an invalid task at index ${index}.`,
      502,
      'NETWORK'
    );
  }

  const status =
    typeof value.status === 'string' &&
    TASK_STATUSES.includes(value.status as TaskStatus)
      ? (value.status as TaskStatus)
      : 'OPEN';

  return {
    taskID:
      typeof value.taskID === 'string'
        ? value.taskID
        : typeof value.id === 'string'
          ? value.id
          : '',
    supplyPinId: typeof value.supplyPinId === 'string' ? value.supplyPinId : '',
    needPinId: typeof value.needPinId === 'string' ? value.needPinId : '',
    quantity:
      typeof value.quantity === 'number' && Number.isFinite(value.quantity)
        ? value.quantity
        : 0,
    status,
    ...(typeof value.claimedBy === 'string' ? { claimedBy: value.claimedBy } : {}),
  };
}

function normalizeTaskResponse(value: unknown): Task {
  return normalizeTask(isRecord(value) && 'task' in value ? value.task : value, 0);
}

export async function getPins(): Promise<Pin[]> {
  const pins = await requestApi<unknown>('/pins');
  if (!Array.isArray(pins)) {
    throw new DispatchApiError(
      'The dispatch API returned an invalid pins response.',
      502,
      'NETWORK'
    );
  }
  return pins as Pin[];
}

export async function getTasks(): Promise<Task[]> {
  const tasks = await requestApi<unknown>('/tasks');
  if (!Array.isArray(tasks)) {
    throw new DispatchApiError(
      'The dispatch API returned an invalid tasks response.',
      502,
      'NETWORK'
    );
  }
  return tasks.map(normalizeTask);
}

export async function createPin(input: CreatePinInput): Promise<Pin> {
  return requestApi<Pin>('/pins', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const response = await requestApi<unknown>('/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return normalizeTaskResponse(response);
}

export async function claimTask(taskID: string): Promise<Task> {
  const response = await requestApi<unknown>(
    `/tasks/${encodeURIComponent(taskID)}/claim`,
    { method: 'POST' }
  );
  return normalizeTaskResponse(response);
}

export async function updateTaskStatus(
  taskID: string,
  status: 'PICKED_UP' | 'DELIVERED'
): Promise<Task> {
  const response = await requestApi<unknown>(
    `/tasks/${encodeURIComponent(taskID)}/status`,
    {
      method: 'POST',
      body: JSON.stringify({ status }),
    }
  );
  return normalizeTaskResponse(response);
}
