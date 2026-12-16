export const SESSION_EXPIRED_EVENT = 'mint-admin:session-expired';

/** Notifies the app shell that an API request no longer has a valid token. */
export function notifySessionExpired(): void {
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}
