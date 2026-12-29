import { catalogueApi } from './catalogueApi';
import type { Ranking } from './analytics';
import type { AdRow } from './earnings';

const reportOptions = {
  initialPageParam: 1,
  // Stop at the server total or an empty page.
  getNextPageParam(last: { items: unknown[]; total: number }, _pages: unknown[], page: number) {
    return last.items.length && page * 10 < last.total ? page + 1 : undefined;
  },
};

// Scope each report to its own series, filters and date range.
function reportRequest({ queryArg, pageParam }: { queryArg: string; pageParam: number }) {
  return { path: '/admin/analytics/' + queryArg + '&limit=10&page=' + pageParam };
}

export const reportApi = catalogueApi.injectEndpoints({
  // Use the same authenticated requests and cancellation as the catalogue.
  endpoints: builder => ({
    rankings: builder.infiniteQuery<Ranking, string, number>({
      infiniteQueryOptions: reportOptions, query: reportRequest,
    }),
    adRows: builder.infiniteQuery<{ items: AdRow[]; total: number }, string, number>({
      infiniteQueryOptions: reportOptions, query: reportRequest,
    }),
  }),
});
