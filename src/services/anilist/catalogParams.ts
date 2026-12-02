import { compactVariables } from '@/services/cache/requestKey'
import { ANIME_FORMATS, AIRING_STATUSES, SEASONS, type AiringStatus, type AnimeFormat, type Season } from './types'
import { CATALOG_SORTS, COUNTRIES, FIRST_YEAR, GENRES, PAGE_SIZES, SORT_ENUMS, type CatalogSort, type Country, type PageSize } from './constants'

/** Catalog state; the URL is its single source of truth (data-model.md → CatalogQuery). */
export interface CatalogQuery {
  search: string
  formats: AnimeFormat[]
  status: AiringStatus | null
  genres: string[]
  season: Season | null
  year: number | null
  minScore: number | null
  country: Country | null
  sort: CatalogSort
  page: number
  perPage: PageSize
}

export const DEFAULT_CATALOG_QUERY: CatalogQuery = {
  search: '',
  formats: [],
  status: null,
  genres: [],
  season: null,
  year: null,
  minScore: null,
  country: null,
  sort: '-popularity',
  page: 1,
  perPage: 24,
}

function oneOf<T extends string>(values: readonly T[], raw: string | null): T | null {
  return raw !== null && (values as readonly string[]).includes(raw) ? (raw as T) : null
}

function listOf<T extends string>(values: readonly T[], raw: string | null): T[] {
  if (!raw) return []
  const picked = new Set(raw.split(',').map((v) => v.trim()))
  return values.filter((v) => picked.has(v))
}

function intIn(raw: string | null, min: number, max: number): number | null {
  if (raw === null || !/^-?\d+$/.test(raw)) return null
  const n = Number(raw)
  return n >= min && n <= max ? n : null
}

export function parseCatalogParams(params: URLSearchParams, now: Date = new Date()): CatalogQuery {
  const score = intIn(params.get('score'), 0, 100)
  const size = intIn(params.get('size'), 1, 100)
  return {
    search: (params.get('q') ?? '').trim().slice(0, 100),
    formats: listOf(ANIME_FORMATS, params.get('format')),
    status: oneOf(AIRING_STATUSES, params.get('status')),
    genres: listOf(GENRES, params.get('genre')),
    season: oneOf(SEASONS, params.get('season')),
    year: intIn(params.get('year'), FIRST_YEAR, now.getFullYear() + 1),
    minScore: score !== null && score % 10 === 0 ? score : null,
    country: oneOf(COUNTRIES, params.get('country')),
    sort: oneOf(CATALOG_SORTS, params.get('sort')) ?? DEFAULT_CATALOG_QUERY.sort,
    page: intIn(params.get('page'), 1, 100_000) ?? 1,
    perPage: (PAGE_SIZES as readonly number[]).includes(size ?? 0) ? (size as PageSize) : DEFAULT_CATALOG_QUERY.perPage,
  }
}

export function toCatalogSearchParams(q: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams()
  const sortedGenres = GENRES.filter((g) => q.genres.includes(g))
  const sortedFormats = ANIME_FORMATS.filter((f) => q.formats.includes(f))
  if (q.search) params.set('q', q.search)
  if (sortedFormats.length) params.set('format', sortedFormats.join(','))
  if (q.status) params.set('status', q.status)
  if (sortedGenres.length) params.set('genre', sortedGenres.join(','))
  if (q.season) params.set('season', q.season)
  if (q.year !== null) params.set('year', String(q.year))
  if (q.minScore !== null) params.set('score', String(q.minScore))
  if (q.country) params.set('country', q.country)
  if (q.sort !== DEFAULT_CATALOG_QUERY.sort) params.set('sort', q.sort)
  if (q.page !== 1) params.set('page', String(q.page))
  if (q.perPage !== DEFAULT_CATALOG_QUERY.perPage) params.set('size', String(q.perPage))
  return params
}

export function canonicalCatalogSearch(params: URLSearchParams, now: Date = new Date()): string {
  return toCatalogSearchParams(parseCatalogParams(params, now)).toString()
}

export function toCatalogVariables(q: CatalogQuery): Record<string, unknown> {
  const sort = [SORT_ENUMS[q.sort], 'ID']
  if (q.search && q.sort === DEFAULT_CATALOG_QUERY.sort) sort.unshift('SEARCH_MATCH')
  return compactVariables({
    search: q.search || undefined,
    format_in: ANIME_FORMATS.filter((f) => q.formats.includes(f)),
    status: q.status ?? undefined,
    genre_in: GENRES.filter((g) => q.genres.includes(g)),
    season: q.season ?? undefined,
    seasonYear: q.year ?? undefined,
    averageScore_greater: q.minScore !== null && q.minScore > 0 ? q.minScore - 1 : undefined,
    countryOfOrigin: q.country ?? undefined,
    sort,
    page: q.page,
    perPage: q.perPage,
  })
}

/** Applies a change; anything other than a page change sends the user back to page 1. */
export function withCatalogPatch(q: CatalogQuery, patch: Partial<CatalogQuery>): CatalogQuery {
  const onlyPage = Object.keys(patch).every((k) => k === 'page')
  return { ...q, ...patch, page: onlyPage ? (patch.page ?? q.page) : 1 }
}

export function countActiveFilters(q: CatalogQuery): number {
  return [q.formats.length > 0, q.status, q.genres.length > 0, q.season, q.year !== null, q.minScore !== null, q.country].filter(Boolean).length
}
