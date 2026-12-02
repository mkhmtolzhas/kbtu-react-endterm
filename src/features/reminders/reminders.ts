import type { AiringInfo } from '@/services/anilist/types'
import type { WatchlistEntry } from '@/types/personal'

export interface Release {
  animeId: number
  title: string
  episode: number
  airingAt: number
}

/** The next not-yet-released episode of every title with a reminder, soonest first. */
export function upcomingReleases(entries: WatchlistEntry[], airing: Record<number, AiringInfo> | undefined, nowSec: number): Release[] {
  const result: Release[] = []
  for (const entry of entries) {
    if (!entry.reminder) continue
    const next = airing?.[entry.animeId]?.upcoming.filter((u) => u.airingAt > nowSec).sort((a, b) => a.airingAt - b.airingAt)[0]
    if (next) result.push({ animeId: entry.animeId, title: entry.snapshot.title, episode: next.episode, airingAt: next.airingAt })
  }
  return result.sort((a, b) => a.airingAt - b.airingAt)
}

export function nextReminder(entries: WatchlistEntry[], airing: Record<number, AiringInfo> | undefined, nowSec: number): Release | null {
  return upcomingReleases(entries, airing, nowSec)[0] ?? null
}

/** Reminded releases in (lastSeenSec, nowSec] — what came out while the app was closed. */
export function releasedSince(entries: WatchlistEntry[], slots: Omit<Release, 'title'>[], lastSeenSec: number, nowSec: number): Release[] {
  const reminded = new Map(entries.filter((e) => e.reminder).map((e) => [e.animeId, e.snapshot.title]))
  return slots
    .filter((s) => reminded.has(s.animeId) && s.airingAt > lastSeenSec && s.airingAt <= nowSec)
    .sort((a, b) => b.airingAt - a.airingAt)
    .map((s) => ({ ...s, title: reminded.get(s.animeId)! }))
}
