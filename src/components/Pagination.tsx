import { useEffect } from 'react';
import { usePageNumber } from '../services/usePageNumber';

// Offer adjacent pages and recover when a deletion removes the last page.
export function Pagination({ pages, total }: { pages: number; total: number }) {
  const { page, setPage } = usePageNumber();

  // Clamp stale page links to the last available result.
  useEffect(() => {
    if (page > Math.max(1, pages)) setPage(Math.max(1, pages), true);
  }, [page, pages, setPage]);

  // Request the preceding result window.
  function previous() {
    setPage(page - 1);
  }

  // Request the following result window.
  function next() {
    setPage(page + 1);
  }

  if (pages < 2) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <button className="secondary" disabled={page <= 1} onClick={previous}>Previous</button>
      <span aria-live="polite">Page {page} of {pages} · {total} results</span>
      <button className="secondary" disabled={page >= pages} onClick={next}>Next</button>
    </nav>
  );
}
