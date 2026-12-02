import { anilistClient, type Result } from './client'
import { AIRING_WINDOW } from './queries'
import { airingWindowSchema } from './schemas'
import { mapMedia } from './mappers'
import { parseWith } from './catalogService'
import type { AiringSlot } from './types'

const MAX_PAGES = 8

export const scheduleService = {
  /** Every episode airing in [from, to), following pagination; adult titles are dropped. */
  async getWeek(from: number, to: number, signal?: AbortSignal): Promise<Result<AiringSlot[]>> {
    const slots: AiringSlot[] = []
    let stale = false
    let savedAt = Date.now()
    for (let page = 1; page <= MAX_PAGES; page++) {
      const result = await anilistClient.request<unknown>(AIRING_WINDOW, { from, to, page }, { signal })
      stale ||= result.stale
      savedAt = Math.min(savedAt, result.savedAt)
      const parsed = parseWith(airingWindowSchema, result.data).Page
      for (const s of parsed.airingSchedules) {
        if (!s.media || s.media.isAdult) continue
        slots.push({ id: s.id, episode: s.episode, airingAt: s.airingAt, anime: mapMedia(s.media) })
      }
      if (!parsed.pageInfo.hasNextPage) break
    }
    return { data: slots, stale, savedAt }
  },
}
