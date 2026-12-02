import { FORMAT_LABELS } from '@/services/anilist/constants'
import type { AiringInfo } from '@/services/anilist/types'
import { WATCH_STATUSES, WATCH_STATUS_LABELS, type WatchlistEntry } from '@/types/personal'
import { DEFAULT_EPISODE_MINUTES, catchUpStats } from '@/features/watchlist/catchUp'

export interface Stat {
  id: 'titles' | 'episodes' | 'hours' | 'meanScore' | 'completion' | 'behind'
  label: string
  value: number | null
  unit?: string
  href: string
}

export interface Segment {
  key: string
  label: string
  count: number
  href: string
}

const round1 = (n: number) => Math.round(n * 10) / 10

function countBy(entries: WatchlistEntry[], keysOf: (e: WatchlistEntry) => string[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const e of entries) for (const key of keysOf(e)) counts.set(key, (counts.get(key) ?? 0) + 1)
  return counts
}

function sortedSegments(counts: Map<string, number>, label: (key: string) => string, href: (key: string) => string): Segment[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, count]) => ({ key, label: label(key), count, href: href(key) }))
}

/** Statistics and breakdowns computed from the user's real list; every item links to its records. */
export function dashboardStats(entries: WatchlistEntry[], airing: Record<number, AiringInfo> | undefined) {
  const episodes = entries.reduce((n, e) => n + e.watched, 0)
  const minutes = entries.reduce((n, e) => n + e.watched * (e.snapshot.duration ?? DEFAULT_EPISODE_MINUTES), 0)
  const scored = entries.filter((e) => e.score !== null)
  const started = entries.filter((e) => e.status !== 'planning')
  const completed = entries.filter((e) => e.status === 'completed').length
  const behind = entries.filter((e) => e.status === 'watching').reduce((n, e) => n + catchUpStats(e, airing?.[e.animeId]).behind, 0)

  const stats: Stat[] = [
    { id: 'titles', label: 'Titles in list', value: entries.length, href: '/my-list' },
    { id: 'episodes', label: 'Episodes watched', value: episodes, href: '/my-list?sort=-updated' },
    { id: 'hours', label: 'Hours watched', value: round1(minutes / 60), unit: 'h', href: '/my-list?status=completed' },
    { id: 'meanScore', label: 'Mean score', value: scored.length ? round1(scored.reduce((n, e) => n + e.score!, 0) / scored.length) : null, unit: '/10', href: '/my-list?sort=title' },
    { id: 'completion', label: 'Completion rate', value: started.length ? Math.round((completed / started.length) * 100) : null, unit: '%', href: '/my-list?status=completed' },
    { id: 'behind', label: 'Episodes behind', value: behind, href: '/planner' },
  ]

  const byStatus: Segment[] = WATCH_STATUSES.map((status) => ({
    key: status,
    label: WATCH_STATUS_LABELS[status],
    count: entries.filter((e) => e.status === status).length,
    href: `/my-list?status=${status}`,
  }))
  const byGenre = sortedSegments(countBy(entries, (e) => e.snapshot.genres), (g) => g, (g) => `/my-list?genre=${encodeURIComponent(g)}`).slice(0, 8)
  const byFormat = sortedSegments(
    countBy(entries, (e) => (e.snapshot.format ? [e.snapshot.format] : [])),
    (f) => FORMAT_LABELS[f as keyof typeof FORMAT_LABELS] ?? f,
    (f) => `/my-list?format=${f}`,
  )

  return { stats, byStatus, byGenre, byFormat }
}
