import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMemo, useState } from 'react'
import { WeekGrid } from '@/components/schedule/WeekGrid'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StaleBadge } from '@/components/ui/StaleBadge'
import { formatLocalDate, fromLocalDateKey, toLocalDateKey } from '@/features/time/localDate'
import { useScheduleParams, useWeeklySchedule } from '@/hooks/useSchedule'
import { useWatchlist } from '@/hooks/useWatchlist'
import type { AiringSlot } from '@/types'

export default function WeeklySchedulePage() {
  useDocumentTitle('Weekly schedule')
  const { query, setQuery } = useScheduleParams()
  const schedule = useWeeklySchedule(query.week)
  const { byId } = useWatchlist()
  const [now] = useState(() => new Date())
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

  const byDay = useMemo(() => {
    if (!schedule.byDay) return null
    if (!query.mine) return schedule.byDay
    const filtered = new Map<string, AiringSlot[]>()
    for (const [day, slots] of schedule.byDay) filtered.set(day, slots.filter((s) => byId.has(s.anime.id)))
    return filtered
  }, [schedule.byDay, query.mine, byId])

  const first = schedule.window.days[0]
  const last = schedule.window.days[6]
  const range = `${formatLocalDate(fromLocalDateKey(first), { day: 'numeric', month: 'short' })} – ${formatLocalDate(fromLocalDateKey(last), { day: 'numeric', month: 'short', year: 'numeric' })}`
  const total = byDay ? [...byDay.values()].reduce((n, s) => n + s.length, 0) : 0

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl">Weekly schedule</h1>
            <p className="text-sm text-muted">
              {range} · times in {timeZone}
            </p>
          </div>
          <StaleBadge stale={schedule.stale} savedAt={schedule.savedAt} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" disabled={query.week <= -4} onClick={() => setQuery({ week: query.week - 1 })}>
            ← Previous week
          </Button>
          <Button variant={query.week === 0 ? 'primary' : 'secondary'} size="sm" onClick={() => setQuery({ week: 0 })}>
            This week
          </Button>
          <Button variant="secondary" size="sm" disabled={query.week >= 4} onClick={() => setQuery({ week: query.week + 1 })}>
            Next week →
          </Button>
          <Checkbox label="My titles only" checked={query.mine} onChange={(e) => setQuery({ mine: e.target.checked })} className="ml-auto" />
        </div>
      </header>

      {schedule.error && !schedule.data ? (
        <ErrorState error={schedule.error} onRetry={schedule.refetch} />
      ) : !byDay ? (
        <div className="grid gap-2 lg:grid-cols-7" aria-busy>
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {total} episode{total === 1 ? '' : 's'} {query.mine ? 'from your list ' : ''}this week
          </p>
          <WeekGrid days={schedule.window.days} byDay={byDay} todayKey={toLocalDateKey(now)} nowSec={now.getTime() / 1000} statusOf={(id) => byId.get(id)?.status} />
        </>
      )}
    </div>
  )
}
