import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Countdown } from '@/components/ui/Countdown'
import { formatLocalDateTime } from '@/features/time/localDate'
import { useReleaseReminders } from '@/hooks/useReleaseReminders'

export function UpcomingReleases() {
  const { enabled, upcoming, released, permission, requestPermission, loading } = useReleaseReminders()
  if (!enabled) return null
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4" aria-labelledby="upcoming-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="upcoming-heading" className="text-lg">
          Upcoming releases
        </h2>
        {permission === 'default' ? (
          <Button size="sm" variant="secondary" onClick={() => void requestPermission()}>
            Enable notifications
          </Button>
        ) : (
          <span className="text-xs text-muted">
            {permission === 'granted' ? 'Browser notifications on while Nextep is open' : 'Notifications are blocked — in-app alerts only'}
          </span>
        )}
      </div>
      {released.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="Released since your last visit">
          {released.slice(0, 5).map((r) => (
            <li key={`${r.animeId}-${r.episode}`} className="flex items-center justify-between gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm">
              <Link to={`/anime/${r.animeId}`} className="truncate font-medium text-success">
                {r.title} — Ep {r.episode}
              </Link>
              <span className="shrink-0 text-xs text-success">Released</span>
            </li>
          ))}
        </ul>
      )}
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : upcoming.length === 0 ? (
        <p className="text-sm text-muted">Turn on “Remind me” for airing titles in your list to see their next episodes here.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {upcoming.map((r) => (
            <li key={`${r.animeId}-${r.episode}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-bg px-3 py-2 text-sm">
              <Link to={`/anime/${r.animeId}`} className="min-w-0 truncate font-medium hover:text-primary">
                {r.title} — Ep {r.episode}
              </Link>
              <span className="flex items-center gap-2 text-xs text-muted">
                {formatLocalDateTime(r.airingAt)}
                <Countdown target={r.airingAt} prefix="in" className="font-semibold text-text" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
