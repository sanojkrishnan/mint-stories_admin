import { apiRequest } from './apiClient';
import { writeStoredSession } from './tokenStorage';
import type { AdminSession } from '../types/admin';

interface LoginResponse extends AdminSession {
  tokenType: 'Bearer';
  expiresIn: number;
}

/** Signs in an admin and saves the returned separate admin JWT. */
export async function loginAdmin(email: string, password: string): Promise<AdminSession> {
  const result = await apiRequest<LoginResponse>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const session = { accessToken: result.accessToken, admin: result.admin };
  writeStoredSession(session);
  return session;
}

// Revoke this browser session without keeping the page open for a slow connection.
export async function logoutAdmin() {
  await apiRequest('/admin/logout', { method: 'POST', keepalive: true, signal: AbortSignal.timeout(8000) });
}
