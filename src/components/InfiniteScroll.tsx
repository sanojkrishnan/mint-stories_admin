import { useEffect, useRef } from 'react';

type Props = {
  more: boolean;
  loading: boolean;
  failed: boolean;
  load: () => void;
  count: number;
  total?: number;
};

// Observe the list end, keeping a keyboard fallback and suspending automatic retries on failure.
export function InfiniteScroll({ more, loading, failed, load, count, total }: Props) {
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!more || loading || failed || !marker.current || !window.IntersectionObserver) return;
    let active = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!active || !entry.isIntersecting) return;
      active = false;
      observer.disconnect();
      load();
    }, { rootMargin: '0px 0px 120px' });
    observer.observe(marker.current);
    return () => { active = false; observer.disconnect(); };
  }, [more, loading, failed, load, count]);

  if (!count && !more) return null;
  return <div ref={marker} className="flex min-h-12 items-center justify-center gap-4 text-sm">
    {failed && more && <span role="alert">Could not load more.</span>}
    <span role="status" className="text-ink/70">
      {loading && more ? 'Loading more...' : total === undefined ? count + ' loaded' : count + ' of ' + total}
    </span>
    {more && !loading && <button type="button" className="font-semibold text-primary" onClick={() => load()}>
      {failed ? 'Retry' : 'Load more'}
    </button>}
  </div>;
}
