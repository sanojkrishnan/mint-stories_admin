import { useEffect, useState } from 'react';

// Keep typing immediate and send only the settled search term to the API.
export function useAdminSearch() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const term = search.trim();
  useEffect(() => {
    const timer = setTimeout(() => setQuery(term), term ? 280 : 0);
    return () => clearTimeout(timer);
  }, [term]);
  return { search, setSearch, query };
}
