import { cx } from '@/components/ui/cx'
import { formatLocalDate, fromLocalDateKey } from '@/features/time/localDate'
import type { AiringSlot, WatchStatus } from '@/types'
import { AiringSlotCard } from './AiringSlotCard'

interface WeekGridProps {
  days: string[]
  byDay: Map<string, AiringSlot[]>
  todayKey: string
  nowSec: number
  statusOf: (animeId: number) => WatchStatus | undefined
}

export function WeekGrid({ days, byDay, todayKey, nowSec, statusOf }: WeekGridProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-7 lg:gap-2">
      {days.map((day) => {
        const slots = byDay.get(day) ?? []
        const isToday = day === todayKey
        return (
          <section key={day} aria-labelledby={`day-${day}`} className={cx('flex min-w-0 flex-col gap-2 rounded-xl p-2', isToday ? 'bg-subtle ring-1 ring-primary/40' : 'bg-surface')}>
            <h2 id={`day-${day}`} className="flex items-baseline justify-between font-sans text-sm font-semibold">
              <span>
                {formatLocalDate(fromLocalDateKey(day), { weekday: 'short', day: 'numeric', month: 'short' })}
                {isToday && <span className="ml-1 text-primary">· Today</span>}
              </span>
              <span className="text-xs font-normal text-muted">{slots.length}</span>
            </h2>
            {slots.length === 0 ? (
              <p className="text-xs text-muted">No episodes</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {slots.map((slot) => (
                  <li key={slot.id}>
                    <AiringSlotCard slot={slot} listStatus={statusOf(slot.anime.id)} past={slot.airingAt < nowSec} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
