import { useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatLocalDate, fromLocalDateKey } from '@/features/time/localDate'
import type { PlanDay, WatchlistEntry } from '@/types'

interface Props {
  days: PlanDay[]
  todayKey: string
  entries: Map<number, WatchlistEntry>
  onMarkWatched: (animeId: number) => Promise<boolean>
}

export function PlanCalendar({ days, todayKey, entries, onMarkWatched }: Props) {
  const [shown, setShown] = useState(14)
  const [busy, setBusy] = useState<number | null>(null)
  if (!days.length) return null
  return (
    <section className="flex flex-col gap-3" aria-labelledby="plan-heading">
      <h2 id="plan-heading" className="text-xl">
        Day by day
      </h2>
      <ol className="flex flex-col gap-2">
        {days.slice(0, shown).map((day) => {
          const isToday = day.date === todayKey
          return (
            <li key={day.date} className="rounded-xl border border-border p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-sans text-sm font-semibold">
                  {formatLocalDate(fromLocalDateKey(day.date), { weekday: 'long', day: 'numeric', month: 'short' })}
                  {isToday && <Badge tone="primary" className="ml-2">Today</Badge>}
                </h3>
                <span className="text-xs text-muted tabular-nums">{day.totalMinutes} min</span>
              </div>
              <ul className="flex flex-col gap-1.5">
                {day.items.map((item) => {
                  const entry = entries.get(item.animeId)
                  const isNext = entry !== undefined && entry.watched + 1 === item.episode && day.date <= todayKey
                  const done = entry !== undefined && entry.watched >= item.episode
                  return (
                    <li key={`${item.animeId}-${item.episode}`} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className={done ? 'text-muted line-through' : undefined}>
                        {item.title} — Ep {item.episode}
                      </span>
                      <span className="text-xs text-muted">{item.minutes} min</span>
                      {item.estimated && <Badge>est.</Badge>}
                      {item.overBudget && <Badge tone="warning">over budget</Badge>}
                      {isNext && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="ml-auto"
                          loading={busy === item.animeId}
                          onClick={async () => {
                            setBusy(item.animeId)
                            await onMarkWatched(item.animeId)
                            setBusy(null)
                          }}
                        >
                          Mark watched
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
      {days.length > shown && (
        <Button variant="ghost" onClick={() => setShown((n) => n + 14)}>
          Show more days ({days.length - shown} left)
        </Button>
      )}
    </section>
  )
}
