import { useSearchParams } from 'react-router-dom';

// Keep page numbers in the URL for back navigation and direct links.
export function usePageNumber() {
  const [params, setParams] = useSearchParams();
  const value = Number(params.get('page'));
  const page = Number.isSafeInteger(value) && value > 0 ? value : 1;

  // Preserve unrelated filters when changing pages.
  function setPage(next: number, replace = false) {
    const updated = new URLSearchParams(params);
    updated.set('page', String(next));
    setParams(updated, { replace, preventScrollReset: true });
  }

  return { page, setPage };
}
