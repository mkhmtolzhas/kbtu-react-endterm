import type { AiringStatus, AnimeFormat, Season } from './types'

export const FORMAT_LABELS: Record<AnimeFormat, string> = {
  TV: 'TV',
  TV_SHORT: 'TV short',
  MOVIE: 'Movie',
  SPECIAL: 'Special',
  OVA: 'OVA',
  ONA: 'ONA',
  MUSIC: 'Music',
}

export const STATUS_LABELS: Record<AiringStatus, string> = {
  RELEASING: 'Airing',
  FINISHED: 'Finished',
  NOT_YET_RELEASED: 'Upcoming',
  HIATUS: 'On hiatus',
  CANCELLED: 'Cancelled',
}

export const SEASON_LABELS: Record<Season, string> = {
  WINTER: 'Winter',
  SPRING: 'Spring',
  SUMMER: 'Summer',
  FALL: 'Fall',
}

export const COUNTRIES = ['JP', 'KR', 'CN', 'TW'] as const
export type Country = (typeof COUNTRIES)[number]

export const COUNTRY_LABELS: Record<Country, string> = {
  JP: 'Japan',
  KR: 'South Korea',
  CN: 'China',
  TW: 'Taiwan',
}

/** Mirrors AniList GenreCollection without adult genres. */
export const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Ecchi',
  'Fantasy',
  'Horror',
  'Mahou Shoujo',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
] as const

export const CATALOG_SORTS = ['-popularity', 'popularity', '-score', 'score', '-start', 'start', 'title', '-title', '-trending'] as const
export type CatalogSort = (typeof CATALOG_SORTS)[number]

export const SORT_LABELS: Record<CatalogSort, string> = {
  '-popularity': 'Most popular',
  popularity: 'Least popular',
  '-score': 'Highest score',
  score: 'Lowest score',
  '-start': 'Newest first',
  start: 'Oldest first',
  title: 'Title A–Z',
  '-title': 'Title Z–A',
  '-trending': 'Trending now',
}

export const SORT_ENUMS: Record<CatalogSort, string> = {
  '-popularity': 'POPULARITY_DESC',
  popularity: 'POPULARITY',
  '-score': 'SCORE_DESC',
  score: 'SCORE',
  '-start': 'START_DATE_DESC',
  start: 'START_DATE',
  title: 'TITLE_ROMAJI',
  '-title': 'TITLE_ROMAJI_DESC',
  '-trending': 'TRENDING_DESC',
}

export const PAGE_SIZES = [12, 24, 48] as const
export type PageSize = (typeof PAGE_SIZES)[number]

export const MIN_SCORES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const

export const FIRST_YEAR = 1940
