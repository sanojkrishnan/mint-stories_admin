import { useEffect, useState } from 'react';
import { apiRequest } from './apiClient';

export interface DailyAudience {
  starts: number;
  completions: number;
  watchSeconds: number;
  day: string;
  views: number;
  uniqueViewers: number;
  refreshedAt?: string;
  provisional: boolean;
}

export interface Overview {
  from: string;
  to: string;
  starts: number;
  completions: number;
  views: number;
  viewerDays: number;
  watchSeconds: number;
  completionRate: number | null;
  daily: DailyAudience[];
  missingDays: string[];
}

export interface AudienceRow {
  daily: Pick<DailyAudience, 'day' | 'views' | 'uniqueViewers'>[];
  id: string;
  name: string;
  viewerDays: number;
  views: number;
  episodeNumber?: number;
  completionRate: number | null;
  watchSeconds: number;
  reached: number;
  dropOffRate: number | null;
}

export interface Ranking {
  items: AudienceRow[];
  total: number;
}

interface Report<T> {
  url: string;
  scope: string;
  page: number;
  data?: T;
  error?: string;
}

// Load one aggregate report and cancel requests when filters change.
export function useAnalytics<T>(path: string, range: string, page = 1) {
  const scope = '/admin/analytics/' + path + '?' + range;
  const url = scope + '&limit=10&page=' + page;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Report<T>>();

  // Only publish responses for the active report.
  useEffect(() => {
    const controller = new AbortController();

    // Load using the existing session and error handling.
    async function loadReport() {
      try {
        const data = await apiRequest<T>(url, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ url, scope, page, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult(previous => ({
            url, scope, page: previous?.scope === scope ? previous.page : page,
            data: previous?.scope === scope ? previous.data : undefined,
            error: error instanceof Error ? error.message : 'Unable to load report.',
          }));
        }
      }
    }

    void loadReport();
    return () => controller.abort();
  }, [url, attempt, scope, page]);

  // Fetch only this report again, keeping the surrounding filters and pages.
  function retry() {
    setResult(previous => previous?.data ? { ...previous, url: '', error: undefined } : undefined);
    setAttempt(value => value + 1);
  }

  if (result?.scope !== scope || (result.url !== url && !result.data)) return undefined;
  return { ...result, retry, loading: result.url !== url, error: result.url === url ? result.error : undefined };
}

export { percentage } from './reportValues';
