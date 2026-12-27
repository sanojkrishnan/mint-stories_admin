import { clearStoredSession, readStoredSession } from './tokenStorage';
import { notifySessionExpired } from './sessionEvents';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1')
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

// Keep pending reads scoped to the session without retaining logged-out credentials.
const sessionReads = new WeakMap<object, Map<string, Promise<unknown>>>();

// Drop obsolete requests before dispatch and keep cancellable requests independent.
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = readStoredSession();
  const login = path === '/admin/login';
  const restoring = path === '/admin/session' && !init.method;
  if (!login && !restoring && !session) throw new ApiClientError('Sign in again.', 401);
  if (!session || login) return sendRequest<T>(path, init, session);
  const pendingReads = sessionReads.get(session) ?? new Map<string, Promise<unknown>>();
  if (init.method && init.method !== 'GET') pendingReads.clear();
  if (Object.keys(init).length) return sendRequest<T>(path, init, session);
  sessionReads.set(session, pendingReads);
  const existing = pendingReads.get(path);
  if (existing) return existing as Promise<T>;
  const request = sendRequest<T>(path, init, session).finally(() => {
    if (pendingReads.get(path) === request) pendingReads.delete(path);
  });
  pendingReads.set(path, request);
  return request;
}

// Restrict admin credentials to the configured API and discard late results after logout.
async function sendRequest<T>(path: string, init: RequestInit, session: ReturnType<typeof readStoredSession>): Promise<T> {
  const destination = new URL(API_BASE_URL, window.location.origin);
  const target = new URL(API_BASE_URL + path, window.location.origin);
  const prefix = destination.pathname.replace(/\/$/, '') + '/admin/';
  if ((import.meta.env.PROD && (window.location.protocol !== 'https:' || destination.protocol !== 'https:')) ||
      destination.username || destination.password || destination.search || destination.hash ||
      target.origin !== destination.origin || !target.pathname.startsWith(prefix) || target.hash ||
      !path.startsWith('/admin/') || path.includes('\\')) {
    throw new ApiClientError('Invalid API destination.', 0);
  }
  const headers = new Headers(init.headers);
  headers.delete('Authorization');
  headers.set('X-Mint-Admin', '1');
  if (session && path !== '/admin/login') headers.set('X-CSRF-Token', session.csrfToken);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Allow immediately cleaned-up effects to abort before any network I/O.
  await Promise.resolve();
  init.signal?.throwIfAborted();
  if (session !== readStoredSession()) throw new ApiClientError('Session changed.', 401);
  // Allow long video conversions but bound ordinary requests and their response bodies.
  const deadline = AbortSignal.timeout(init.body instanceof FormData ? 30 * 60_000 : 30_000);
  const signal = init.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
  let response: Response;
  let envelope: ApiEnvelope<T>;
  try {
    response = await fetch(target, { ...init, signal, headers, redirect: 'error', cache: 'no-store',
      credentials: 'include', referrerPolicy: 'strict-origin' });
    envelope = await readEnvelope<T>(response);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    const message = deadline.aborted ? 'Request timed out.' : 'Could not reach the server.';
    throw new ApiClientError(message + (init.method && init.method !== 'GET'
      ? ' Check the latest result before submitting again.' : ' Check your connection and retry.'), 0);
  }
  if (session !== readStoredSession()) throw new ApiClientError('Session changed.', 401);
  if (response.status === 401 && session && path !== '/admin/login') {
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
    const parsed = await response.json();
    if (!parsed || typeof parsed.success !== 'boolean') {
      return { success: false, message: 'The server returned an unreadable response.' };
    }
    return parsed as ApiEnvelope<T>;
  } catch (error) {
    if (error instanceof DOMException && error.name !== 'SyntaxError') throw error;
    return { success: false, message: 'The server returned an unreadable response.' };
  }
}
