import { Link } from 'react-router'
import { formatLocalDate, fromLocalDateKey } from '@/features/time/localDate'
import { WATCH_STATUS_LABELS, type Activity, type WatchStatus } from '@/types'

const ICON_PATHS: Record<Activity['type'], string> = {
  episodeLogged: 'M8 5v14l11-7z',
  statusChanged: 'M7 7h11l-3-3M17 17H6l3 3',
  planSaved: 'M7 3v3M17 3v3M4 9h16M5 6h14v14H5z',
  entryAdded: 'M12 5v14M5 12h14',
  entryRemoved: 'M5 12h14',
}

function ActivityIcon({ type }: { type: Activity['type'] }) {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill={type === 'episodeLogged' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICON_PATHS[type]} />
    </svg>
  )
}

function statusLabel(value: string | undefined) {
  return value && value in WATCH_STATUS_LABELS ? WATCH_STATUS_LABELS[value as WatchStatus] : value
}

function describe(a: Activity) {
  switch (a.type) {
    case 'episodeLogged':
      return a.details.episode ? `Watched episode ${a.details.episode}` : 'Watched an episode'
    case 'statusChanged':
      return `Status: ${statusLabel(a.details.from)} → ${statusLabel(a.details.to)}`
    case 'planSaved':
      return a.details.to && /^\d{4}-\d{2}-\d{2}$/.test(a.details.to) ? `Saved a catch-up plan (caught up by ${formatLocalDate(fromLocalDateKey(a.details.to), { day: 'numeric', month: 'short' })})` : 'Saved a catch-up plan'
    case 'entryAdded':
      return `Added to list${a.details.to ? ` as ${statusLabel(a.details.to)?.toLowerCase()}` : ''}`
    case 'entryRemoved':
      return 'Removed from list'
  }
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function ago(date: Date | null) {
  if (!date) return 'just now'
  const minutes = Math.round((date.getTime() - Date.now()) / 60000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export function ActivityList({ items }: { items: Activity[] }) {
  if (!items.length) return <p className="text-sm text-muted">No activity yet. Log an episode or save a plan and it will appear here.</p>
  return (
    <ol className="flex flex-col divide-y divide-border">
      {items.map((a) => (
        <li key={a.id} className="flex items-start gap-3 py-2.5">
          <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-subtle text-xs">
            <ActivityIcon type={a.type} />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm">
              {a.animeId && a.title ? (
                <Link to={`/anime/${a.animeId}`} className="font-medium hover:text-primary">
                  {a.title}
                </Link>
              ) : null}
              {a.animeId && a.title ? ' — ' : ''}
              {describe(a)}
            </span>
            <time className="text-xs text-muted" dateTime={a.at?.toISOString()} title={a.at ? a.at.toLocaleString('en-GB') : undefined}>
              {ago(a.at)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  )
}
