import { addLocalDays, startOfLocalDay, toLocalDateKey, toUnixSeconds, weekdayIndex } from '@/features/time/localDate'
import { DEFAULT_EPISODE_MINUTES } from '@/features/watchlist/catchUp'
import type { AiringInfo } from '@/services/anilist/types'
import type { PlanDay, PlanItem, PlanResult, WatchlistEntry } from '@/types/personal'

/** One "watching" title as the planner sees it. */
export interface PlannerShow {
  animeId: number
  title: string
  watched: number
  /** Episodes already released at the start of the plan. */
  aired: number
  total: number | null
  duration: number | null
  /** Known future releases (Unix seconds), from the airing schedule. */
  upcoming: { episode: number; airingAt: number }[]
}

export interface PlannerInput {
  shows: PlannerShow[]
  dailyMinutes: number
  /** 0 = Monday … 6 = Sunday */
  weekdays: number[]
  /** animeIds, highest priority first */
  priority: number[]
  startDate: Date
  horizonDays?: number
}

export const PLAN_HORIZON_DAYS = 365
export const MIN_DAILY_MINUTES = 15
export const MAX_DAILY_MINUTES = 600
const WEEK = 7 * 24 * 60 * 60

/**
 * Release times of the episodes after `aired`: known ones from the schedule, then weekly from the
 * last known release until the total is reached (or the horizon, when the total is unknown).
 */
export function releaseSchedule(show: PlannerShow, horizonEndSec: number): number[] {
  const known = show.upcoming.filter((u) => u.episode > show.aired).sort((a, b) => a.episode - b.episode)
  const times: number[] = []
  let episode = show.aired
  let last: number | null = null
  for (const node of known) {
    if (node.episode !== episode + 1) break
    if (show.total !== null && node.episode > show.total) break
    times.push(node.airingAt)
    last = node.airingAt
    episode = node.episode
  }
  if (last === null) return times
  while ((show.total === null || episode < show.total) && last + WEEK <= horizonEndSec) {
    last += WEEK
    episode++
    times.push(last)
  }
  return times
}

export function defaultPriority(shows: PlannerShow[]): number[] {
  const behind = (s: PlannerShow) => Math.max(0, s.aired - s.watched)
  const next = (s: PlannerShow) => s.upcoming.find((u) => u.episode > s.aired)?.airingAt ?? Number.POSITIVE_INFINITY
  return [...shows].sort((a, b) => behind(a) - behind(b) || next(a) - next(b) || a.animeId - b.animeId).map((s) => s.animeId)
}

function orderShows(shows: PlannerShow[], priority: number[]): PlannerShow[] {
  const byId = new Map(shows.map((s) => [s.animeId, s]))
  const ordered = priority.map((id) => byId.get(id)).filter((s): s is PlannerShow => Boolean(s))
  const rest = defaultPriority(shows.filter((s) => !priority.includes(s.animeId))).map((id) => byId.get(id)!)
  return [...ordered, ...rest]
}

interface Simulation {
  caughtUpOn: string | null
  days: PlanDay[]
}

function simulate(input: PlannerInput, dailyMinutes: number): Simulation {
  const horizon = input.horizonDays ?? PLAN_HORIZON_DAYS
  const start = startOfLocalDay(input.startDate)
  const horizonEnd = toUnixSeconds(addLocalDays(start, horizon))
  const weekdays = new Set(input.weekdays)
  const shows = orderShows(input.shows, input.priority).map((show) => ({
    show,
    minutes: show.duration ?? DEFAULT_EPISODE_MINUTES,
    estimated: show.duration === null,
    future: releaseSchedule(show, horizonEnd),
    next: show.watched + 1,
  }))
  const releasedBy = (s: (typeof shows)[number], endSec: number) => s.show.aired + s.future.filter((t) => t < endSec).length
  const days: PlanDay[] = []

  for (let d = 0; d < horizon; d++) {
    const date = addLocalDays(start, d)
    const dayEnd = toUnixSeconds(addLocalDays(start, d + 1))
    if (weekdays.has(weekdayIndex(date))) {
      const items: PlanItem[] = []
      let budget = dailyMinutes
      for (const s of shows) {
        while (s.next <= releasedBy(s, dayEnd) && budget > 0) {
          const overBudget = s.minutes > dailyMinutes
          if (overBudget ? items.length > 0 : s.minutes > budget) break
          items.push({ animeId: s.show.animeId, title: s.show.title, episode: s.next, minutes: s.minutes, ...(overBudget ? { overBudget: true } : {}), ...(s.estimated ? { estimated: true } : {}) })
          budget = overBudget ? 0 : budget - s.minutes
          s.next++
        }
      }
      if (items.length) days.push({ date: toLocalDateKey(date), items, totalMinutes: items.reduce((sum, i) => sum + i.minutes, 0) })
    }
    const backlog = shows.reduce((sum, s) => sum + Math.max(0, releasedBy(s, dayEnd) - (s.next - 1)), 0)
    if (backlog === 0 && days.length) return { caughtUpOn: days[days.length - 1].date, days }
  }
  return { caughtUpOn: null, days }
}

/** Smallest daily budget (same weekdays) that catches up within the horizon, or null if none does. */
export function minDailyMinutes(input: PlannerInput): number | null {
  if (simulate(input, MAX_DAILY_MINUTES).caughtUpOn === null) return null
  let low = MIN_DAILY_MINUTES
  let high = MAX_DAILY_MINUTES
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (simulate(input, mid).caughtUpOn !== null) high = mid
    else low = mid + 1
  }
  return low
}

/** Day-by-day catch-up plan: whole episodes, within budget, on chosen weekdays, never before release. */
export function buildPlan(input: PlannerInput): PlanResult {
  const behind = input.shows.some((s) => s.aired > s.watched)
  if (!behind || input.weekdays.length === 0) return { kind: 'nothingBehind', caughtUpOn: null, minDailyMinutes: null, days: [] }
  const { caughtUpOn, days } = simulate(input, input.dailyMinutes)
  if (caughtUpOn) return { kind: 'caughtUp', caughtUpOn, minDailyMinutes: null, days }
  return { kind: 'never', caughtUpOn: null, minDailyMinutes: minDailyMinutes(input), days }
}

/** Builds planner input rows from "watching" entries and their airing data. */
export function toPlannerShows(entries: WatchlistEntry[], airing: Record<number, AiringInfo> | undefined): PlannerShow[] {
  return entries
    .filter((e) => e.status === 'watching')
    .map((e) => {
      const info = airing?.[e.animeId]
      const aired = info?.aired ?? (e.snapshot.status === 'FINISHED' ? (e.snapshot.episodes ?? e.watched) : e.watched)
      return {
        animeId: e.animeId,
        title: e.snapshot.title,
        watched: e.watched,
        aired,
        total: info?.total ?? e.snapshot.episodes,
        duration: info?.duration ?? e.snapshot.duration,
        upcoming: info?.upcoming ?? [],
      }
    })
}
