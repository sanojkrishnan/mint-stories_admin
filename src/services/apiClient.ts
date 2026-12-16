import { clearStoredSession, readStoredSession } from './tokenStorage';
import { notifySessionExpired } from './sessionEvents';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1')
  .replace(/\/$/, '');

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  /** Creates a typed API error with the server status and stable code. */
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

/** Sends a JSON API request and handles expired admin credentials consistently. */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const session = readStoredSession();
  if (session) headers.set('Authorization', `Bearer ${session.accessToken}`);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const envelope = await readEnvelope<T>(response);
  if (response.status === 401 && path !== '/admin/login') {
    clearStoredSession();
    notifySessionExpired();
  }
  if (!response.ok || !envelope.success || envelope.data === undefined) {
    throw new ApiClientError(
      envelope.message || 'The request could not be completed.',
      response.status,
      envelope.code,
    );
  }
  return envelope.data;
}

/** Parses an API response body while tolerating an empty or invalid response. */
async function readEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  try {
    return await response.json() as ApiEnvelope<T>;
  } catch {
    return { success: false, message: 'The server returned an unreadable response.' };
  }
}
