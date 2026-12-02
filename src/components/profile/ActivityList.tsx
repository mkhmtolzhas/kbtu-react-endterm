import { Link } from 'react-router'
import { WATCH_STATUS_LABELS, type Activity, type WatchStatus } from '@/types'

const ICONS: Record<Activity['type'], string> = {
  episodeLogged: '▶',
  statusChanged: '⇄',
  planSaved: '🗓',
  entryAdded: '+',
  entryRemoved: '−',
}

function statusLabel(value: string | undefined) {
  return value && value in WATCH_STATUS_LABELS ? WATCH_STATUS_LABELS[value as WatchStatus] : value
}

function describe(a: Activity) {
  switch (a.type) {
    case 'episodeLogged':
      return `Watched episode ${a.details.episode ?? '?'}`
    case 'statusChanged':
      return `Status: ${statusLabel(a.details.from)} → ${statusLabel(a.details.to)}`
    case 'planSaved':
      return a.details.to && /^\d{4}-/.test(a.details.to) ? `Saved a catch-up plan (caught up by ${a.details.to})` : 'Saved a catch-up plan'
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
            {ICONS[a.type]}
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
