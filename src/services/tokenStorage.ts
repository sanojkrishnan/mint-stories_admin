import type { AdminSession } from '../types/admin';

let activeSession: AdminSession | null = null;

// Discard persisted credentials from previous versions without reading them.
try {
  window.localStorage.removeItem('mint-stories-admin-session');
} catch {
  // Browsers with disabled storage can still use an in-memory session.
}

// Only use credentials issued during this page lifecycle.
export function readStoredSession(): AdminSession | null {
  if (activeSession && isTokenExpired(activeSession.accessToken)) clearStoredSession();
  return activeSession;
}

// Keep administrator tokens out of persistent browser storage.
export function writeStoredSession(session: AdminSession): void {
  activeSession = session;
}

// Drop the token on logout or expiry.
export function clearStoredSession(): void {
  activeSession = null;
}

// Check expiry locally while the server verifies the token and admin role.
export function isTokenExpired(token: string): boolean {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(window.atob(base64));
    return !Number.isFinite(exp) || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
