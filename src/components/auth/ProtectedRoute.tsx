import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { sessionExpired } from '../../features/auth/authSlice';
import { isTokenExpired } from '../../services/tokenStorage';

/** Protects admin pages and clears the session when its JWT expires. */
export function ProtectedRoute() {
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const activeSession = Boolean(session && !isTokenExpired(session.expiresAt));

  useEffect(() => {
    if (!session) return undefined;
    const { expiresAt } = session;
    if (isTokenExpired(expiresAt)) {
      dispatch(sessionExpired());
      return undefined;
    }
    const timer = window.setTimeout(
      () => dispatch(sessionExpired()),
      Math.max(0, expiresAt - Date.now()),
    );
    // Recheck immediately when a suspended browser tab resumes.
    function checkExpiry() {
      if (isTokenExpired(expiresAt)) dispatch(sessionExpired());
    }
    document.addEventListener('visibilitychange', checkExpiry);
    window.addEventListener('pageshow', checkExpiry);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkExpiry);
      window.removeEventListener('pageshow', checkExpiry);
    };
  }, [dispatch, session]);

  if (!activeSession) return <Navigate to="/login" replace />;
  return <Outlet />;
}

// Keep direct navigation consistent with the server's super-admin permissions.
export function SuperAdminRoute() {
  const role = useAppSelector(state => state.auth.session?.admin.role);
  return role === 'super_admin' ? <Outlet /> : <Navigate to="/" replace />;
}
