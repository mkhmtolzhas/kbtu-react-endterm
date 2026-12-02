import { addLocalDays, startOfLocalWeek, toLocalDateKey, toUnixSeconds, fromUnixSeconds } from '@/features/time/localDate'
import type { AiringSlot } from '@/services/anilist/types'

export interface WeekWindow {
  from: number
  to: number
  /** Local date keys Monday … Sunday */
  days: string[]
}

/** Local Monday 00:00 → next Monday 00:00 for the week `offset` weeks from now. */
export function weekWindow(offset: number, now: Date = new Date()): WeekWindow {
  const monday = addLocalDays(startOfLocalWeek(now), offset * 7)
  const next = addLocalDays(monday, 7)
  return { from: toUnixSeconds(monday), to: toUnixSeconds(next), days: Array.from({ length: 7 }, (_, i) => toLocalDateKey(addLocalDays(monday, i))) }
}

/** Groups a complete set of airing slots by the user's local day (not filtering a paged API result). */
export function groupByLocalDay(slots: AiringSlot[]): Map<string, AiringSlot[]> {
  const groups = new Map<string, AiringSlot[]>()
  for (const slot of [...slots].sort((a, b) => a.airingAt - b.airingAt)) {
    const key = toLocalDateKey(fromUnixSeconds(slot.airingAt))
    groups.set(key, [...(groups.get(key) ?? []), slot])
  }
  return groups
}

export interface ScheduleQuery {
  week: number
  mine: boolean
}

export function parseScheduleParams(params: URLSearchParams): ScheduleQuery {
  const raw = params.get('week')
  const n = raw !== null && /^-?\d+$/.test(raw) ? Number(raw) : 0
  return { week: n >= -4 && n <= 4 ? n : 0, mine: params.get('mine') === '1' }
}

export function toScheduleParams(q: ScheduleQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (q.week !== 0) params.set('week', String(q.week))
  if (q.mine) params.set('mine', '1')
  return params
}
