import { anilistClient, type Result } from './client'
import { ApiError, NotFoundError } from './errors'
import { ANIME_DETAILS, CATALOG_PAGE, SEASON_PAGE } from './queries'
import { catalogPageSchema, detailsSchema } from './schemas'
import { mapCatalogPage, mapDetails } from './mappers'
import { toCatalogVariables, type CatalogQuery } from './catalogParams'
import type { AnimeDetails, CatalogPageResult, Season } from './types'
import type { z } from 'zod'

export function parseWith<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const parsed = schema.safeParse(data)
  if (!parsed.success) throw new ApiError(200, 'Unexpected response from the anime database')
  return parsed.data
}

export function parseAnimeId(id: string | number | undefined): number {
  const n = typeof id === 'number' ? id : /^\d+$/.test(id ?? '') ? Number(id) : NaN
  if (!Number.isSafeInteger(n) || n <= 0) throw new NotFoundError('Invalid title id')
  return n
}

export const catalogService = {
  async search(query: CatalogQuery, signal?: AbortSignal): Promise<Result<CatalogPageResult>> {
    const result = await anilistClient.request<unknown>(CATALOG_PAGE, toCatalogVariables(query), { signal })
    return { ...result, data: mapCatalogPage(parseWith(catalogPageSchema, result.data)) }
  },

  async getDetails(id: string | number | undefined, signal?: AbortSignal): Promise<Result<AnimeDetails>> {
    const animeId = parseAnimeId(id)
    const result = await anilistClient.request<unknown>(ANIME_DETAILS, { id: animeId }, { signal })
    const parsed = parseWith(detailsSchema, result.data)
    if (!parsed.Media) throw new NotFoundError()
    return { ...result, data: mapDetails(parsed.Media) }
  },

  async getSeason(year: number, season: Season, page = 1, signal?: AbortSignal): Promise<Result<CatalogPageResult>> {
    const result = await anilistClient.request<unknown>(SEASON_PAGE, { season, seasonYear: year, page, perPage: 50, sort: ['POPULARITY_DESC', 'ID'] }, { signal })
    return { ...result, data: mapCatalogPage(parseWith(catalogPageSchema, result.data)) }
  },

  async getTrending(year: number, season: Season, signal?: AbortSignal): Promise<Result<CatalogPageResult>> {
    const result = await anilistClient.request<unknown>(SEASON_PAGE, { season, seasonYear: year, page: 1, perPage: 12, sort: ['TRENDING_DESC', 'ID'] }, { signal })
    return { ...result, data: mapCatalogPage(parseWith(catalogPageSchema, result.data)) }
  },
}
