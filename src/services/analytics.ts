import { useEffect, useState } from 'react';
import { apiRequest } from './apiClient';

export interface DailyAudience {
  day: string;
  views: number;
  uniqueViewers: number;
  refreshedAt: string;
  provisional: boolean;
}

export interface Overview {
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
  const [result, setResult] = useState<Report<T>>();

  // Only publish responses for the active report.
  useEffect(() => {
    const controller = new AbortController();

    let loading = false;
    // Load using the existing session and error handling.
    async function loadReport() {
      if (loading) return;
      loading = true;
      try {
        const data = await apiRequest<T>(url, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ url, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ url, error: error instanceof Error ? error.message : 'Unable to load report.' });
        }
      } finally { loading = false; }
    }

    void loadReport();
    // Keep current reports fresh while the dashboard is visible.
    const timer = window.setInterval(() => {
      if (!document.hidden) void loadReport();
    }, 30000);
    return () => { window.clearInterval(timer); controller.abort(); };
  }, [url]);

  return result?.url === url ? result : undefined;
}

// Format ratios without presenting an undefined denominator as zero.
export function percentage(value: number | null) {
  return value == null ? '—' : (value * 100).toFixed(1) + '%';
}
