import { uniqueRows } from '../services/uniqueRows';
import { InfiniteScroll } from './InfiniteScroll';
import { reportApi } from '../services/reportApi';
import { catalogueError } from '../services/catalogueApi';
import { ReadError } from './ui/SectionBoundary';
import { duration } from '../services/reportValues';
import { percentage, type AudienceRow } from '../services/analytics';

interface TableProps {
  title: string;
  path: string;
  range: string;
  selected?: string;
  onSelect?: (item: AudienceRow) => void;
}

// Render rankings or an ordered episode funnel with independent scrolling.
export function AnalyticsTable({ title, path, range, selected, onSelect }: TableProps) {
  const report = reportApi.useRankingsInfiniteQuery(path + '?' + range);
  const funnel = path.endsWith('/funnel');
  const items = uniqueRows(report.currentData) ?? [];
  let maximum = 1;
  for (const item of items) maximum = Math.max(maximum, funnel ? item.reached : item.views);

  // Draw a relative volume bar alongside its exact value.
  function volume(value: number) {
    return (
      <div className="min-w-24">
        {value.toLocaleString()}
        <div className="mt-1 h-2 rounded-full bg-primary/10">
          <div className="h-full rounded-full bg-primary" style={{ width: value / maximum * 100 + '%' }} />
        </div>
      </div>
    );
  }

  // Keep the selected drama visible and expose selection to keyboard users.
  function renderRow(item: AudienceRow) {
    const days = [];
    for (const day of item.daily) {
      days.push(
        <li key={day.day} className="whitespace-nowrap py-1">
          {day.day.slice(0, 10)} · {day.uniqueViewers.toLocaleString()}
        </li>,
      );
    }
    return (
      <tr className="border-t border-ink/10 aria-selected:bg-primary/10" key={item.id}
        aria-selected={onSelect ? selected === item.id : undefined}>
        <th scope="row" className="max-w-56 break-words p-3 text-left font-semibold">
          {onSelect ? (
            <button
              className="text-left text-primary underline-offset-4 hover:underline"
              onClick={
                // Update the episode breakdown for this series.
                () => onSelect(item)
              }
            >{item.name}</button>
          ) : funnel ? `Ep. ${item.episodeNumber}` + (item.name === 'Episode ' + item.episodeNumber ? '' : ' · ' + item.name) : item.name}
        </th>
        <td className="p-3">{funnel ? item.views.toLocaleString() : volume(item.views)}</td>
        <td className="p-3">
          <details>
            <summary className="cursor-pointer">{item.viewerDays.toLocaleString()}</summary>
            <p className="mt-2 text-xs font-semibold">Daily unique viewers</p>
            <ul className="max-h-44 overflow-y-auto text-xs">{days.length ? days : <li>No activity</li>}</ul>
          </details>
        </td>
        {funnel && <td className="p-3">{item.views ? duration(item.watchSeconds / item.views) : '—'}</td>}
        {funnel && <td className="p-3">{percentage(item.completionRate)}</td>}
        {funnel && <td className="p-3">{volume(item.reached)}</td>}
        {funnel && <td className="p-3">{percentage(item.dropOffRate)}</td>}
      </tr>
    );
  }

  return (
    <section className="min-w-0 rounded-2xl border border-ink/10 p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {onSelect && <p className="mt-1 text-sm text-ink/70">Select a series to see its episode funnel.</p>}
      {funnel && <p className="mt-1 text-sm text-ink/70">
        Reached counts viewers who watched in order from episode 1 on the same UTC day.
        Drop-off is the percentage lost from the previous step. A dash means no baseline.
      </p>}
      <p className="mt-1 text-xs text-ink/70">Viewer-days count each viewer once per day. Expand a count for daily totals. Bars compare rows loaded so far.</p>
      {report.isFetching && !report.currentData && <p role="status">Loading…</p>}
      {report.error && !report.isFetchNextPageError && <ReadError message={catalogueError(report.error)} retry={report.refetch} />}
      {report.currentData && !items.length && <p className="mt-4 text-sm">No activity in this period.</p>}
      {items.length > 0 && (
        <div className="mt-4 max-h-[65vh] overflow-auto">
          <table className="w-full text-right text-sm tabular-nums" aria-label={title}>
            <thead className="bg-ink/5 text-xs text-ink/70">
              <tr>
                <th className="p-3 text-left">{funnel ? 'Episode' : 'Name'}</th>
                <th className="p-3">Qualified views</th>
                <th className="p-3">Viewer-days</th>
                {funnel && <th className="p-3">Time / view</th>}
                {funnel && <th className="p-3">Completion</th>}
                {funnel && <th className="p-3">Reached</th>}
                {funnel && <th className="p-3">Drop-off</th>}
              </tr>
            </thead>
            <tbody>{items.map(renderRow)}</tbody>
          </table>
        <InfiniteScroll count={items.length} total={report.currentData?.pages[0]?.total}
        more={report.hasNextPage} loading={report.isFetching} failed={!!report.error} load={report.fetchNextPage} />
        </div>
      )}
    </section>
  );
}
