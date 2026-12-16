import { useLocation } from 'react-router-dom';

/** Provides a temporary scaffold page until its feature page is implemented. */
export function PagePlaceholder() {
  const location = useLocation();
  return <div className="rounded-2xl border border-ink/10 bg-white p-8 text-ink">{location.pathname}</div>;
}
