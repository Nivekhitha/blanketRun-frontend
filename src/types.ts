export type PinType = 'SUPPLY' | 'NEED';

export type TaskStatus = 'OPEN' | 'CLAIMED' | 'PICKED_UP' | 'DELIVERED';

export type UserRole = 'coordinator' | 'volunteer';

export interface Pin {
  pinID: string;
  type: PinType;
  name: string;
  lat: number;
  lng: number;
  quantity: number;
}

export interface Task {
  taskID: string;
  supplyPinId: string;
  needPinId: string;
  quantity: number;
  status: TaskStatus;
  claimedBy?: string;
}

export interface MockUser {
  userId: string;
  name: string;
  role: UserRole;
  zone: string;
}

export interface CognitoUser {
  sub: string;
  email: string;
  role: UserRole;
}

export type TaskFilter = 'all' | 'open' | 'mine' | 'delivered';

export type PanelView = 'tasks' | 'add-pin' | 'new-task' | 'pin-detail';

export interface CreatePinInput {
  type: PinType;
  name: string;
  lat: number;
  lng: number;
  quantity: number;
}

export interface CreateTaskInput {
  supplyPinId: string;
  needPinId: string;
  quantity: number;
}

export type ApiErrorCode =
  | 'CONFLICT'
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'NETWORK';

export class DispatchApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly serverMessage?: string;

  constructor(
    message: string,
    status: number,
    code: ApiErrorCode,
    serverMessage?: string
  ) {
    super(message);
    this.name = 'DispatchApiError';
    this.status = status;
    this.code = code;
    this.serverMessage = serverMessage;
  }
}
