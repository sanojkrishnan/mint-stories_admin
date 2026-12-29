import { createApi } from '@reduxjs/toolkit/query/react';
import type { Category, Drama, Episode, PageResult } from '../types/admin';
import { apiRequest } from './apiClient';

interface CatalogueRequest {
  path: string;
  method?: 'POST' | 'PUT' | 'DELETE';
  values?: object;
  list?: boolean;
}

type DramaFields = Pick<Drama, 'title' | 'synopsis' | 'coverUrl' | 'categoryIds' | 'tags' | 'language' | 'status'>;
type CategoryFields = Omit<Category, '_id'>;
type CategoryChange = { id?: never; values: CategoryFields } | { id: string; values: Partial<CategoryFields> };
type DeletedRecord = { id: string; deleted: true };

/** Collects every page so ordering and filtering cover the entire catalogue. */
async function listRecords(path: string, signal: AbortSignal) {
  const records: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const result = await apiRequest<PageResult<unknown>>(
      `${path}?page=${page}&limit=100`, { signal },
    );
    records.push(...result.items);
    if (page >= result.pages) return records;
  }
}

/** Adapts the authenticated API client to Redux Toolkit Query. */
async function requestCatalogue({ path, method, values, list }: CatalogueRequest, { signal }: { signal: AbortSignal }) {
  try {
    const data = list
      ? await listRecords(path, signal)
      : await apiRequest(path, { method, body: values instanceof FormData ? values : JSON.stringify(values), signal });
    return { data };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Unable to reach the catalogue.' };
  }
}

/** Converts query and mutation failures to readable notices. */
export function catalogueError(error: unknown) {
  return typeof error === 'string' ? error : 'The request failed. Please try again.';
}

const catalogueOptions = {
  initialPageParam: 1,
  // Follow the server page count for the current filter.
  getNextPageParam(last: PageResult<unknown>) {
    return last.items.length && last.page < last.pages ? last.page + 1 : undefined;
  },
};

export const catalogueApi = createApi({
  reducerPath: 'catalogue',
  baseQuery: requestCatalogue,
  keepUnusedDataFor: 0,
  tagTypes: ['Categories', 'Dramas', 'Episodes'],
  // Define authenticated catalogue operations and cache dependencies.
  endpoints: (builder) => ({
    getEpisodes: builder.infiniteQuery<PageResult<Episode>, { dramaId: string; latest: boolean }, number>({
      infiniteQueryOptions: catalogueOptions,
      // Fetch only the highest number when preparing a new upload.
      query: ({ queryArg: { dramaId, latest }, pageParam: page }) => ({
        path: '/admin/episodes?' + new URLSearchParams({
          dramaId, page: String(page), order: latest ? 'desc' : 'asc', limit: latest ? '1' : '20',
        }),
      }),
      providesTags: ['Episodes'],
    }),
    getEpisodeById: builder.query<Episode, string>({
      // Resolve edit links independently of the current page.
      query: id => ({ path: '/admin/episodes/' + encodeURIComponent(id) }),
      providesTags: ['Episodes'],
    }),
    getCategoryPage: builder.infiniteQuery<PageResult<Category>, string, number>({
      infiniteQueryOptions: catalogueOptions,
      // Leave the full category selector available in the drama editor.
      query: ({ queryArg, pageParam }) => ({ path: '/admin/categories?limit=20&page=' + pageParam + queryArg }),
      providesTags: ['Categories'],
    }),
    uploadVideo: builder.mutation<Episode, { id: string; file: File }>({
      // Submit the video with the multipart field expected by the media endpoint.
      query: ({ id, file }) => {
        const values = new FormData();
        values.append('video', file);
        return { path: '/admin/episodes/' + id + '/upload', method: 'POST', values };
      },
      invalidatesTags: ['Episodes'],
    }),
    getDramas: builder.infiniteQuery<PageResult<Drama>, string, number>({
      infiniteQueryOptions: catalogueOptions,
      // Search the entire catalogue before selecting one page.
      query: ({ queryArg, pageParam }) => ({ path: '/admin/dramas?limit=20&page=' + pageParam + '&' + queryArg }),
      providesTags: ['Dramas'],
    }),
    getDramaById: builder.query<Drama, string>({
      // Load a single record for direct links to its editor.
      query: (id) => ({ path: `/admin/dramas/${encodeURIComponent(id)}` }),
      providesTags: ['Dramas'],
    }),
    saveDrama: builder.mutation<Drama, { id?: string; values: DramaFields }>({
      // Create a drama or update its editable fields.
      query: ({ id, values }) => ({
        path: id ? `/admin/dramas/${id}` : '/admin/dramas',
        method: id ? 'PUT' : 'POST', values,
      }),
      invalidatesTags: ['Dramas'],
    }),
    uploadCover: builder.mutation<Drama, { id: string; file: File; featured?: boolean }>({
      // Leave the multipart boundary to the browser.
      query: ({ id, file, featured }) => {
        const values = new FormData();
        values.append('cover', file);
        return { path: '/admin/dramas/' + id + (featured ? '/featured-cover' : '/cover'), method: 'POST', values };
      },
      invalidatesTags: ['Dramas'],
    }),
    deleteDrama: builder.mutation<DeletedRecord, string>({
      // Remove the confirmed drama.
      query: (id) => ({ path: `/admin/dramas/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Dramas'],
    }),
    getCategories: builder.query<Category[], void>({
      // Load all categories, including inactive ones.
      query: () => ({ path: '/admin/categories', list: true }),
      providesTags: ['Categories'],
    }),
    saveCategory: builder.mutation<Category, CategoryChange>({
      // Send only the fields provided by the editor or toggle.
      query: ({ id, values }) => ({
        path: id ? `/admin/categories/${id}` : '/admin/categories',
        method: id ? 'PUT' : 'POST', values,
      }),
      invalidatesTags: ['Categories'],
    }),
    deleteCategory: builder.mutation<DeletedRecord, string>({
      // Delete by MongoDB identifier.
      query: (id) => ({ path: `/admin/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Categories'],
    }),
  }),
});
