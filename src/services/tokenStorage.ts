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
  if (activeSession && isTokenExpired(activeSession.expiresAt)) clearStoredSession();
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

// The server still enforces the signed deadline on every request.
export function isTokenExpired(expiresAt: number): boolean {
  return !Number.isFinite(expiresAt) || expiresAt <= Date.now();
}
