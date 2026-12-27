import { useState } from 'react';
import type { PageResult } from '../types/admin';

// Retain the last successful page only within this exact series or filter selection.
export function useDisplayedPage<T>(scope: string, current?: PageResult<T>) {
  const [previous, setPrevious] = useState({ scope, data: current });
  if (scope !== previous.scope || (current && previous.data !== current)) {
    setPrevious({ scope, data: current });
  }
  return current ?? (scope === previous.scope ? previous.data : undefined);
}
