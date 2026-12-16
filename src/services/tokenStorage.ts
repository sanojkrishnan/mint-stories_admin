import type { AdminSession } from '../types/admin';

const SESSION_KEY = 'mint-stories-admin-session';

/** Reads a still-valid admin session from local storage. */
export function readStoredSession(): AdminSession | null {
  const rawValue = window.localStorage.getItem(SESSION_KEY);
  if (!rawValue) return null;

  try {
    const session = JSON.parse(rawValue) as AdminSession;
    if (!session.accessToken || isTokenExpired(session.accessToken)) {
      clearStoredSession();
      return null;
    }
    return session;
  } catch {
    clearStoredSession();
    return null;
  }
}

/** Persists the authenticated admin session for page reloads. */
export function writeStoredSession(session: AdminSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/** Removes the saved token and admin identity on logout or expiry. */
export function clearStoredSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

/** Checks the token expiry claim without trusting local storage metadata. */
export function isTokenExpired(token: string): boolean {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return true;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(base64)) as { exp?: number };
    return !payload.exp || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
