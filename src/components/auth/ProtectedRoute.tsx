import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { sessionExpired } from '../../features/auth/authSlice';
import { isTokenExpired } from '../../services/tokenStorage';

/** Protects admin pages and clears the session when its JWT expires. */
export function ProtectedRoute() {
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const activeSession = Boolean(session && !isTokenExpired(session.accessToken));

  useEffect(() => {
    if (!session) return undefined;
    const payload = readExpiry(session.accessToken);
    if (!payload) {
      dispatch(sessionExpired());
      return undefined;
    }
    const timer = window.setTimeout(
      () => dispatch(sessionExpired()),
      Math.max(0, payload * 1000 - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [dispatch, session]);

  if (!activeSession) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Reads a numeric expiry claim for scheduling the proactive logout timer. */
function readExpiry(token: string): number | null {
  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) return null;
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(base64)) as { exp?: number };
    return payload.exp || null;
  } catch {
    return null;
  }
}
