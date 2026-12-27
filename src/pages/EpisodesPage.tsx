import { useDisplayedPage } from '../services/useDisplayedPage';
import { Pagination } from '../components/Pagination';
import { usePageNumber } from '../services/usePageNumber';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InlineNotice } from '../components/ui/InlineNotice';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeading } from '../components/ui/PageHeading';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { catalogueApi, catalogueError } from '../services/catalogueApi';
import { apiRequest } from '../services/apiClient';
import type { Episode } from '../types/admin';

// Show only episodes belonging to the selected drama, ordered by episode number.
export function EpisodesPage({ upload = false }: { upload?: boolean }) {
  const { dramaId = '', episodeId } = useParams();
  const drama = catalogueApi.useGetDramaByIdQuery(dramaId);
  const { page } = usePageNumber();
  const records = catalogueApi.useGetEpisodesQuery({
    dramaId, page: upload ? 1 : page, latest: upload,
  }, { skip: !!episodeId });
  const selectedRecord = catalogueApi.useGetEpisodeByIdQuery(episodeId ?? '', { skip: !episodeId });
  const path = '/dramas/' + dramaId + '/episodes';
  const displayed = useDisplayedPage(JSON.stringify([dramaId, upload, episodeId]), records.currentData);
  const error = drama.error || (!displayed && records.error) || selectedRecord.error;
  if (error) return <InlineNotice>{catalogueError(error)} <button type="button" className="underline" onClick={() => {
    if (drama.error) void drama.refetch();
    if (selectedRecord.error) void selectedRecord.refetch();
    if (records.error) void records.refetch();
  }}>Retry</button>  <Link to="/dramas">Back to dramas</Link></InlineNotice>;
  const selected = selectedRecord.currentData;
  if (!drama.currentData || (episodeId ? !selected : !displayed)) return <LoadingState />;
  if (selected && selected.dramaId !== dramaId) return <InlineNotice>Episode not found.</InlineNotice>;
  const episodes = displayed?.items ?? [];

  // Offer replacement for existing episodes, including previously failed uploads.
  function renderEpisode(item: Episode) {
    const sample = item.hlsPath?.startsWith('placeholders/');
    return (
      <li key={item._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-semibold">Episode {item.episodeNumber} {item.title && '· ' + item.title}</h2>
          <p className="mt-1 text-sm text-ink/70">
            {sample ? 'Sample placeholder' : item.status === 'processing' ? 'Awaiting video or processing' : item.status}
            {item.durationSeconds ? ' · ' + item.durationSeconds + ' seconds' : ''}
          </p>
        </div>
        <Link className="secondary" to={path + '/' + item._id + '/edit'}>
          {item.hlsPath && !sample ? 'Replace video' : 'Upload video'}
        </Link>
      </li>
    );
  }

  return (
    <>
      <Link to={upload ? path : '/dramas'} className="mb-4 inline-block text-sm font-semibold text-primary">
        ‹ {upload ? 'All episodes' : 'Dramas'}
      </Link>
      <PageHeading title={drama.currentData.title}
        description={drama.currentData.status === 'published'
          ? 'Ready episodes appear in the mobile app.' : 'Publish this drama to make ready episodes visible in the mobile app.'}
        action={!upload && <Link className="rounded-xl bg-primary px-5 py-3 font-semibold text-white"
          to={path + '/new'}>Add episode</Link>} />
      {upload ? (
        <VideoForm key={episodeId ?? dramaId} dramaId={dramaId} episode={selected}
          nextNumber={(episodes.at(-1)?.episodeNumber ?? 0) + 1} />
      ) : (
        <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/15">
          {episodes.length ? episodes.map(renderEpisode) : <li className="p-6">Add your first episode to upload a video.</li>}
        </ul>
      )}
      {displayed && records.error && <InlineNotice>{catalogueError(records.error)} <button onClick={records.refetch}>Retry</button></InlineNotice>}
      {!upload && displayed && <Pagination {...displayed} loading={records.isFetching && !records.currentData} />}
    </>
  );
}

// Keep the created episode ID on failed uploads so retries cannot create duplicates.
function VideoForm({ episode, dramaId, nextNumber }: { episode?: Episode; dramaId: string; nextNumber: number }) {
  const navigate = useNavigate();
  const [id, setId] = useState(episode?._id);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadVideo] = catalogueApi.useUploadVideoMutation();

  // Release local media when the file changes or the screen closes.
  useEffect(() => {
    // Discard the browser preview URL.
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  // Validate the local file before creating an episode record.
  function chooseVideo(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    setError('');
    setFile(undefined);
    setPreview(undefined);
    if (!selected) return;
    if (!selected.type.startsWith('video/') || !selected.size || selected.size > 2 * 1024 ** 3) {
      setError('Choose a nonempty video up to 2 GiB.');
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  // Create the metadata once and wait for server-side HLS processing to finish.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !file) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      let target = id;
      if (!target) {
        const created = await apiRequest<Episode>('/admin/episodes', {
          method: 'POST',
          body: JSON.stringify({ dramaId, episodeNumber: Number(fields.get('number')), title: fields.get('title') }),
        });
        target = created._id;
        setId(target);
      }
      const result = await uploadVideo({ id: target, file });
      if (result.error) setError(catalogueError(result.error));
      else navigate('/dramas/' + dramaId + '/episodes', { replace: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save the episode.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5 rounded-2xl border border-ink/15 p-6">
      <h2 className="text-lg font-bold">{episode ? 'Upload video for episode ' + episode.episodeNumber : 'New episode'}</h2>
      {!episode && (
        <fieldset disabled={busy || !!id} className="space-y-4">
          <label className="block">Episode number
            <input required name="number" type="number" min="1" step="1" defaultValue={nextNumber} className="control mt-2" />
          </label>
          <label className="block">Title (optional)
            <input name="title" maxLength={200} className="control mt-2" />
          </label>
        </fieldset>
      )}
      <label className="block">Video file
        <input required disabled={busy} type="file" accept="video/*" onChange={chooseVideo} className="control mt-2" />
      </label>
      <p className="text-sm text-ink/70">MP4 recommended · Up to 2 GiB. Uploading replaces the current video once processing succeeds.</p>
      {preview && <video className="max-h-72 w-full rounded-xl bg-ink" src={preview} controls preload="metadata" />}
      {error && <InlineNotice>{error}</InlineNotice>}
      {busy && <p role="status">Uploading and converting to HLS. Keep this page open until processing finishes.</p>}
      <PrimaryButton type="submit" busy={busy} disabled={busy || !file}>Upload video</PrimaryButton>
    </form>
  );
}
