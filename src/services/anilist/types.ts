/** Domain models for AniList data (see specs/.../data-model.md → External). Timestamps are Unix seconds. */

export const ANIME_FORMATS = ['TV', 'TV_SHORT', 'MOVIE', 'SPECIAL', 'OVA', 'ONA', 'MUSIC'] as const
export type AnimeFormat = (typeof ANIME_FORMATS)[number]

export const AIRING_STATUSES = ['FINISHED', 'RELEASING', 'NOT_YET_RELEASED', 'CANCELLED', 'HIATUS'] as const
export type AiringStatus = (typeof AIRING_STATUSES)[number]

export const SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'FALL'] as const
export type Season = (typeof SEASONS)[number]

export interface AnimeTitle {
  romaji: string
  english: string | null
  native: string | null
  /** english ?? romaji */
  display: string
}

export interface NextAiring {
  episode: number
  airingAt: number
}

export interface AnimeSummary {
  id: number
  title: AnimeTitle
  coverImage: { large: string; color: string | null }
  format: AnimeFormat | null
  status: AiringStatus | null
  episodes: number | null
  duration: number | null
  season: Season | null
  seasonYear: number | null
  /** 0–100 */
  averageScore: number | null
  popularity: number
  genres: string[]
  nextAiringEpisode: NextAiring | null
}

export interface FuzzyDate {
  year: number | null
  month: number | null
  day: number | null
}

export interface AnimeDetails extends AnimeSummary {
  bannerImage: string | null
  /** Plain-text paragraphs derived from AniList HTML. */
  description: string[]
  startDate: FuzzyDate
  endDate: FuzzyDate
  studios: string[]
  countryOfOrigin: string | null
  trending: number
  /** Up to 25 not-yet-aired episodes. */
  airingSchedule: NextAiring[]
}

export interface AiringSlot {
  id: number
  episode: number
  airingAt: number
  anime: AnimeSummary
}

/** Planner/reminder input: how many episodes are out and what is coming. */
export interface AiringInfo {
  animeId: number
  aired: number
  total: number | null
  duration: number | null
  status: AiringStatus | null
  upcoming: NextAiring[]
}

export interface CatalogPageResult {
  items: AnimeSummary[]
  page: number
  perPage: number
  hasNextPage: boolean
  lastPage: number
  total: number
  totalCapped: boolean
}
