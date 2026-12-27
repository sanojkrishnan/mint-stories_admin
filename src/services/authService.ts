import { apiRequest, ApiClientError } from './apiClient';
import { writeStoredSession, isTokenExpired } from './tokenStorage';
import type { AdminSession } from '../types/admin';

interface LoginResponse extends AdminSession {
  expiresIn: number;
}

/** Signs in an admin and keeps only non-cookie session metadata in memory. */
export async function loginAdmin(email: string, password: string): Promise<AdminSession> {
  const result = await apiRequest<LoginResponse>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const session = { csrfToken: result.csrfToken, expiresAt: result.expiresAt, admin: result.admin };
  writeStoredSession(session);
  try { window.localStorage.removeItem('mint-admin-signed-out'); } catch { /* Storage disabled. */ }
  return session;
}

// Never restore an unconfirmed sign-out when a browser reloads offline.
export async function restoreAdminSession(): Promise<AdminSession | null> {
  try {
    if (window.localStorage.getItem('mint-admin-signed-out')) return null;
  } catch { /* Cookies can still work without local storage. */ }
  try {
    const session = await apiRequest<AdminSession>('/admin/session');
    if (isTokenExpired(session.expiresAt)) return null;
    writeStoredSession(session);
    return session;
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

// Revoke this browser session without keeping the page open for a slow connection.
export async function logoutAdmin() {
  try { window.localStorage.setItem('mint-admin-signed-out', '1'); } catch { /* Storage disabled. */ }
  await apiRequest('/admin/logout', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(8000) });
}
