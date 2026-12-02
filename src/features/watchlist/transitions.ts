import type { AiringStatus, AnimeSummary, AiringInfo } from '@/services/anilist/types'
import type { ActivityEvent, EntrySnapshot, WatchStatus, WatchlistEntry } from '@/types/personal'

/** What we know about a show's episodes: total (if known) and how many have aired. */
export interface EpisodeInfo {
  status: AiringStatus | null
  total: number | null
  aired: number | null
}

export const WATCHED_HARD_CAP = 5000

export function episodeInfoFromAnime(anime: Pick<AnimeSummary, 'status' | 'episodes' | 'nextAiringEpisode'>): EpisodeInfo {
  const aired = anime.nextAiringEpisode ? anime.nextAiringEpisode.episode - 1 : anime.status === 'FINISHED' ? anime.episodes : null
  return { status: anime.status, total: anime.episodes, aired }
}

export function episodeInfoFromEntry(snapshot: EntrySnapshot, airing?: AiringInfo): EpisodeInfo {
  if (airing) return { status: airing.status ?? snapshot.status, total: airing.total ?? snapshot.episodes, aired: airing.aired }
  return { status: snapshot.status, total: snapshot.episodes, aired: snapshot.status === 'FINISHED' ? snapshot.episodes : null }
}

export function maxWatchable(info: EpisodeInfo): number {
  if (info.status === 'FINISHED') return info.total ?? info.aired ?? WATCHED_HARD_CAP
  if (info.status === 'NOT_YET_RELEASED') return 0
  if (info.aired !== null) return info.aired
  return info.total ?? WATCHED_HARD_CAP
}

function isFinal(info: EpisodeInfo, watched: number): boolean {
  return info.status === 'FINISHED' && info.total !== null && info.total > 0 && watched >= info.total
}

function event(entry: WatchlistEntry, type: ActivityEvent['type'], details: ActivityEvent['details']): ActivityEvent {
  return { type, animeId: entry.animeId, title: entry.snapshot.title, details }
}

/** New progress + automatic status transitions, with the activity events they produce. */
export function applyProgress(entry: WatchlistEntry, info: EpisodeInfo, watched: number): { entry: WatchlistEntry; events: ActivityEvent[] } {
  const events: ActivityEvent[] = []
  let status: WatchStatus = entry.status
  if (watched > entry.watched) {
    events.push(event(entry, 'episodeLogged', { episode: watched }))
    if (status === 'planning') status = 'watching'
    if (isFinal(info, watched)) status = 'completed'
  } else if (watched < entry.watched && status === 'completed') {
    status = 'watching'
  }
  if (status !== entry.status) events.push(event(entry, 'statusChanged', { from: entry.status, to: status }))
  return { entry: { ...entry, watched, status }, events }
}

export function applyStatus(entry: WatchlistEntry, info: EpisodeInfo, status: WatchStatus): { entry: WatchlistEntry; events: ActivityEvent[] } {
  if (status === entry.status) return { entry, events: [] }
  const watched = status === 'completed' && info.status === 'FINISHED' && info.total ? info.total : entry.watched
  return { entry: { ...entry, status, watched }, events: [event(entry, 'statusChanged', { from: entry.status, to: status })] }
}
