import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePageNumber } from '../services/usePageNumber';

type Props = { page: number; pages: number; total: number; loading: boolean };

// Clamp only confirmed results. A pending page must never redirect to the previous one.
export function Pagination(props: Props) {
  const { page, setPage } = usePageNumber();
  const last = Math.max(1, props.pages);
  useEffect(() => {
    if (!props.loading && props.page === page && page > last) setPage(last, true);
  }, [page, last, props.loading, props.page, setPage]);
  return <PageControls {...props} requested={page} change={setPage} />;
}

// Keep the navigation in place as rows change and indicate only the requested direction.
export function PageControls({ page, pages, total, loading, requested, change }: Props & {
  requested: number; change: (page: number) => void;
}) {
  const bar = useRef<HTMLElement>(null);
  const anchor = useRef<{ top: number; scroll: number } | null>(null);
  useLayoutEffect(() => {
    if (loading || !anchor.current) return;
    const { top, scroll } = anchor.current;
    anchor.current = null;
    if (bar.current && Math.abs(scroll - window.scrollY) < 2) {
      window.scrollBy(0, bar.current.getBoundingClientRect().top - top);
    }
  }, [loading, page]);

  // Skip repeated clicks until this page finishes loading.
  function control(label: string, target: number) {
    const pending = loading && requested === target;
    return <button type="button" aria-busy={pending} aria-disabled={loading}
      disabled={target < 1 || target > pages}
      className="secondary relative min-w-24 aria-busy:border-primary aria-busy:text-primary"
      onClick={() => {
        if (loading || !bar.current) return;
        anchor.current = { top: bar.current.getBoundingClientRect().top, scroll: window.scrollY };
        change(target);
      }}>
      {label}
      {pending && <span className="absolute bottom-0 left-2 right-2 h-0.5 animate-pulse bg-primary" />}
    </button>;
  }

  if (pages < 2) return null;
  return <nav ref={bar} aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
    {control('Previous', page - 1)}
    <span className="tabular-nums" aria-live="polite">Page {page} of {pages} &middot; {total} results</span>
    {control('Next', page + 1)}
  </nav>;
}
