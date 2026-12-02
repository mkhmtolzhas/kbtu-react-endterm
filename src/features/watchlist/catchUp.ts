import type { AiringInfo } from '@/services/anilist/types'
import type { WatchlistEntry } from '@/types/personal'
import { episodeInfoFromEntry, type EpisodeInfo } from './transitions'

export const DEFAULT_EPISODE_MINUTES = 24

/** Episodes known to be out right now (null when we can't tell). */
export function airedCount(info: EpisodeInfo): number | null {
  if (info.status === 'FINISHED') return info.total ?? info.aired
  if (info.status === 'NOT_YET_RELEASED') return 0
  return info.aired
}

export function catchUpStats(entry: WatchlistEntry, airing?: AiringInfo) {
  const info = episodeInfoFromEntry(entry.snapshot, airing)
  const aired = airedCount(info)
  const behind = aired === null ? 0 : Math.max(0, aired - entry.watched)
  const duration = airing?.duration ?? entry.snapshot.duration ?? DEFAULT_EPISODE_MINUTES
  return { aired, behind, minutesBehind: behind * duration, durationEstimated: !(airing?.duration ?? entry.snapshot.duration) }
}
