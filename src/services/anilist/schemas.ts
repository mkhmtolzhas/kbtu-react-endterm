import { z } from 'zod'
import { AIRING_STATUSES, ANIME_FORMATS, SEASONS } from './types'

const nullableString = z.string().nullable().catch(null)
const nullableNumber = z.number().nullable().catch(null)

export const nextAiringSchema = z.object({ episode: z.number(), airingAt: z.number() })

export const mediaSchema = z.object({
  id: z.number(),
  title: z.object({ romaji: nullableString, english: nullableString, native: nullableString }),
  coverImage: z.object({ large: nullableString, color: nullableString }).nullable().catch(null),
  format: z.enum(ANIME_FORMATS).nullable().catch(null),
  status: z.enum(AIRING_STATUSES).nullable().catch(null),
  episodes: nullableNumber,
  duration: nullableNumber,
  season: z.enum(SEASONS).nullable().catch(null),
  seasonYear: nullableNumber,
  averageScore: nullableNumber,
  popularity: nullableNumber,
  genres: z.array(z.string()).nullable().catch(null),
  nextAiringEpisode: nextAiringSchema.nullable().catch(null),
})
export type RawMedia = z.infer<typeof mediaSchema>

const fuzzyDateSchema = z
  .object({ year: nullableNumber, month: nullableNumber, day: nullableNumber })
  .nullable()
  .catch(null)

export const detailsMediaSchema = mediaSchema.extend({
  bannerImage: nullableString,
  description: nullableString,
  countryOfOrigin: nullableString,
  trending: nullableNumber,
  startDate: fuzzyDateSchema,
  endDate: fuzzyDateSchema,
  studios: z.object({ nodes: z.array(z.object({ name: z.string() })) }).nullable().catch(null),
  airingSchedule: z.object({ nodes: z.array(nextAiringSchema) }).nullable().catch(null),
})
export type RawDetails = z.infer<typeof detailsMediaSchema>

export const pageInfoSchema = z.object({
  total: nullableNumber,
  currentPage: nullableNumber,
  lastPage: nullableNumber,
  hasNextPage: z.boolean().nullable().catch(null),
  perPage: nullableNumber,
})

export const catalogPageSchema = z.object({
  Page: z.object({ pageInfo: pageInfoSchema, media: z.array(mediaSchema) }),
})

export const detailsSchema = z.object({ Media: detailsMediaSchema.nullable() })

export const airingForIdsSchema = z.object({
  Page: z.object({
    media: z.array(
      z.object({
        id: z.number(),
        status: z.enum(AIRING_STATUSES).nullable().catch(null),
        episodes: nullableNumber,
        duration: nullableNumber,
        nextAiringEpisode: nextAiringSchema.nullable().catch(null),
        airingSchedule: z.object({ nodes: z.array(nextAiringSchema) }).nullable().catch(null),
      }),
    ),
  }),
})

export const airingWindowSchema = z.object({
  Page: z.object({
    pageInfo: z.object({ hasNextPage: z.boolean().nullable().catch(null) }),
    airingSchedules: z.array(
      z.object({
        id: z.number(),
        episode: z.number(),
        airingAt: z.number(),
        media: mediaSchema.extend({ isAdult: z.boolean().nullable().catch(null) }).nullable().catch(null),
      }),
    ),
  }),
})

export const releasedBetweenSchema = z.object({
  Page: z.object({ airingSchedules: z.array(z.object({ mediaId: z.number(), episode: z.number(), airingAt: z.number() })) }),
})
