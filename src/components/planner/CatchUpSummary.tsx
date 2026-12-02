import { Link } from 'react-router'
import { formatLocalDate, fromLocalDateKey } from '@/features/time/localDate'
import type { PlanResult, WatchlistEntry } from '@/types'

interface Row {
  entry: WatchlistEntry
  aired: number | null
  behind: number
  minutesBehind: number
}

function hours(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h} h ${m ? `${m} min` : ''}`.trim() : `${m} min`
}

export function CatchUpSummary({ rows, result, weekdays }: { rows: Row[]; result: PlanResult; weekdays: number }) {
  const totalBehind = rows.reduce((s, r) => s + r.behind, 0)
  const totalMinutes = rows.reduce((s, r) => s + r.minutesBehind, 0)
  return (
    <section className="flex flex-col gap-4" aria-labelledby="summary-heading">
      <div
        role="status"
        className={
          result.kind === 'never'
            ? 'rounded-2xl border border-warning/40 bg-warning-soft p-4'
            : 'rounded-2xl border border-success/30 bg-success-soft p-4'
        }
      >
        {result.kind === 'caughtUp' && result.caughtUpOn && (
          <p className="text-lg">
            You’ll be caught up on <strong className="font-display">{formatLocalDate(fromLocalDateKey(result.caughtUpOn), { weekday: 'long', day: 'numeric', month: 'long' })}</strong>.
          </p>
        )}
        {result.kind === 'never' && (
          <p className="text-lg">
            At this pace you won’t catch up — new episodes come out faster than you watch.{' '}
            {result.minDailyMinutes !== null ? (
              <>
                You need at least <strong>{result.minDailyMinutes} min</strong> on each selected day (<strong>{hours(result.minDailyMinutes * weekdays)}</strong> a week).
              </>
            ) : (
              'Even 10 hours a day wouldn’t be enough within a year — try more watch days.'
            )}
          </p>
        )}
        {result.kind === 'nothingBehind' && (
          <p className="text-lg">
            You’re all caught up. <Link to="/schedule" className="font-medium text-primary underline">See what airs this week</Link>.
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[28rem] text-sm">
          <caption id="summary-heading" className="sr-only">
            Episodes behind per title
          </caption>
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Title</th>
              <th className="px-3 py-2 text-right font-medium">Aired</th>
              <th className="px-3 py-2 text-right font-medium">Watched</th>
              <th className="px-3 py-2 text-right font-medium">Behind</th>
              <th className="px-3 py-2 text-right font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.entry.animeId} className="border-t border-border">
                <td className="max-w-56 truncate px-3 py-2">
                  <Link to={`/anime/${r.entry.animeId}`} className="hover:text-primary">
                    {r.entry.snapshot.title}
                  </Link>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{r.aired ?? '—'}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.entry.watched}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{r.behind}</td>
                <td className="px-3 py-2 text-right tabular-nums">{hours(r.minutesBehind)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border bg-surface font-semibold">
            <tr>
              <td className="px-3 py-2">Total</td>
              <td />
              <td />
              <td className="px-3 py-2 text-right tabular-nums">{totalBehind}</td>
              <td className="px-3 py-2 text-right tabular-nums">{hours(totalMinutes)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
