import { useEffect } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { sessionExpired } from '../../features/auth/authSlice';
import { SESSION_EXPIRED_EVENT } from '../../services/sessionEvents';

/** Clears Redux auth state when a service reports an expired API credential. */
export function SessionExpiryListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    /** Handles an expired-token event from the API service layer. */
    function handleExpiry() {
      dispatch(sessionExpired());
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpiry);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpiry);
  }, [dispatch]);

  return null;
}
