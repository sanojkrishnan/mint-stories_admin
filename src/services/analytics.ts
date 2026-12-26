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
  data?: T;
  error?: string;
}

// Load one aggregate report and cancel requests when filters change.
export function useAnalytics<T>(path: string, range: string, page = 1) {
  const url = '/admin/analytics/' + path + '?' + range + '&limit=10&page=' + page;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Report<T>>();

  // Only publish responses for the active report.
  useEffect(() => {
    const controller = new AbortController();

    // Load using the existing session and error handling.
    async function loadReport() {
      try {
        const data = await apiRequest<T>(url, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ url, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ url, error: error instanceof Error ? error.message : 'Unable to load report.' });
        }
      }
    }

    void loadReport();
    return () => controller.abort();
  }, [url, attempt]);

  // Fetch only this report again, keeping the surrounding filters and pages.
  function retry() {
    setResult(undefined);
    setAttempt(value => value + 1);
  }

  return result?.url === url ? { ...result, retry } : undefined;
}

export { percentage } from './reportValues';
