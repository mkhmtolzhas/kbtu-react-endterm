import { anilistClient, type Result } from './client'
import { AIRING_FOR_IDS, RELEASED_BETWEEN } from './queries'
import { airingForIdsSchema, releasedBetweenSchema } from './schemas'
import { parseWith } from './catalogService'
import type { AiringInfo } from './types'

type RawAiring = ReturnType<typeof airingForIdsSchema.parse>['Page']['media'][number]

/** data-model.md → AiringInfo.aired: FINISHED → total; otherwise next episode − 1. */
export function toAiringInfo(raw: RawAiring): AiringInfo {
  const aired = raw.status === 'FINISHED' ? (raw.episodes ?? 0) : raw.nextAiringEpisode ? raw.nextAiringEpisode.episode - 1 : raw.status === 'NOT_YET_RELEASED' ? 0 : (raw.episodes ?? 0)
  const upcoming = raw.airingSchedule?.nodes.length ? raw.airingSchedule.nodes : raw.nextAiringEpisode ? [raw.nextAiringEpisode] : []
  return { animeId: raw.id, aired, total: raw.episodes, duration: raw.duration, status: raw.status, upcoming }
}

export function normaliseIds(ids: Iterable<number>): number[] {
  return [...new Set(ids)].filter((id) => Number.isSafeInteger(id) && id > 0).sort((a, b) => a - b)
}

export const airingService = {
  /** One request per 50 ids; ids are de-duplicated and sorted so every caller shares the cache key. */
  async getAiring(ids: Iterable<number>, signal?: AbortSignal): Promise<Result<Record<number, AiringInfo>>> {
    const sorted = normaliseIds(ids)
    const chunks: number[][] = []
    for (let i = 0; i < sorted.length; i += 50) chunks.push(sorted.slice(i, i + 50))
    const results = await Promise.all(chunks.map((chunk) => anilistClient.request<unknown>(AIRING_FOR_IDS, { ids: chunk }, { signal })))
    const data: Record<number, AiringInfo> = {}
    for (const result of results) {
      for (const media of parseWith(airingForIdsSchema, result.data).Page.media) data[media.id] = toAiringInfo(media)
    }
    return {
      data,
      stale: results.some((r) => r.stale),
      savedAt: results.length ? Math.min(...results.map((r) => r.savedAt)) : Date.now(),
    }
  },

  /** Episodes of the given titles released in (from, to]. */
  async getReleasedBetween(ids: Iterable<number>, from: number, to: number, signal?: AbortSignal): Promise<Result<{ animeId: number; episode: number; airingAt: number }[]>> {
    const sorted = normaliseIds(ids)
    if (!sorted.length) return { data: [], stale: false, savedAt: Date.now() }
    const result = await anilistClient.request<unknown>(RELEASED_BETWEEN, { ids: sorted, from, to: to + 1 }, { signal })
    const slots = parseWith(releasedBetweenSchema, result.data).Page.airingSchedules.map((s) => ({ animeId: s.mediaId, episode: s.episode, airingAt: s.airingAt }))
    return { ...result, data: slots }
  },
}
