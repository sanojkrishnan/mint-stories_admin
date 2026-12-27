import { useDisplayedPage } from '../services/useDisplayedPage';
import { useState } from 'react';
import { Pagination } from '../components/Pagination';
import { usePageNumber } from '../services/usePageNumber';
import { Link, useSearchParams } from 'react-router-dom';
import { DramaCover } from '../components/DramaCover';
import { catalogueApi, catalogueError } from '../services/catalogueApi';
import type { Drama } from '../types/admin';
import { DeleteDialog } from '../components/ui/CatalogueDialog';
import { InlineNotice } from '../components/ui/InlineNotice';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeading } from '../components/ui/PageHeading';

// Apply filters on the server and retain them when navigating back.
export function DramasPage() {
  const { page } = usePageNumber();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const query = new URLSearchParams({ page: String(page) });
  if (search.trim()) query.set('q', search.trim());
  if (status) query.set('status', status);
  const dramas = catalogueApi.useGetDramasQuery(query.toString());
  const [deleteDrama, deletion] = catalogueApi.useDeleteDramaMutation();
  const [target, setTarget] = useState<Drama>();
  // Return to the first page whenever a filter changes.
  function filter(field: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(field, value);
    else next.delete(field);
    setParams(next, { replace: true });
  }

  /** Clear the selection and any error from the previous attempt. */
  function dismissDeletion() {
    setTarget(undefined);
    deletion.reset();
  }

  /** Remove the selected drama after explicit confirmation. */
  async function confirmDeletion() {
    if (target && (await deleteDrama(target._id)).data) dismissDeletion();
  }

  /** Display publication status and actions for one matching drama. */
  function renderDrama(drama: Drama) {
    const { _id, title, tags, language, status } = drama;
    return (
      <li key={_id} className="flex flex-wrap items-center gap-4 p-5">
        <div className="h-24 w-[54px] shrink-0"><DramaCover url={drama.coverUrl} /></div>
        <div className="min-w-40 flex-1 wrap-anywhere">
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-ink/70">{[language, ...tags].filter(Boolean).join(' · ')}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
          status === 'published' ? 'bg-primary/15' : status === 'hidden' ? 'bg-ink text-white' : 'bg-ink/5'
        }`}>{status}</span>
        <div className="flex flex-wrap gap-2">
          <Link to={`/dramas/${_id}/analytics`} className="secondary">Analytics</Link>
          <Link to={`/dramas/${_id}/episodes`} className="secondary">Episodes</Link>
          <Link to={`/dramas/${_id}/edit`} className="secondary">Edit</Link>
          <button className="secondary"
            // Ask for confirmation before making a delete request.
            onClick={() => setTarget(drama)}>Delete</button>
        </div>
      </li>
    );
  }

  const displayed = useDisplayedPage(JSON.stringify([search, status]), dramas.currentData);
  const matches = displayed?.items;
  return (
    <>
      <PageHeading title="Dramas" description="Manage titles, categories and publication status."
        action={<Link className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white" to="/dramas/new">New drama</Link>} />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <input name="search" maxLength={200} type="search" className="control" placeholder="Search titles and tags" aria-label="Search titles and tags"
          // Update the search as the editor types.
          value={search} onChange={(event) => filter('q', event.target.value)} />
        <select name="filter" className="control" aria-label="Filter by status"
          // Narrow the list to one status.
          value={status} onChange={(event) => filter('status', event.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>
      {dramas.isFetching && !matches && <LoadingState />}
      {dramas.error && <InlineNotice>{catalogueError(dramas.error)} <button className="underline" onClick={dramas.refetch}>Retry</button></InlineNotice>}
      {matches && (
        <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/15">
          {!matches.length && <li className="p-6">{search || status ? 'No dramas match these filters.' : 'No dramas yet.'}</li>}
          {matches.map(renderDrama)}
        </ul>
      )}
      {displayed && <Pagination {...displayed} loading={dramas.isFetching && !dramas.currentData} />}
      {target && <DeleteDialog name={target.title} busy={deletion.isLoading} onDismiss={dismissDeletion}
        error={deletion.error && catalogueError(deletion.error)} onConfirm={confirmDeletion} />}
    </>
  );
}
