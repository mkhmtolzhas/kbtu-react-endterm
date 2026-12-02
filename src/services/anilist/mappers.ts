import type { AnimeDetails, AnimeSummary, CatalogPageResult, FuzzyDate } from './types'
import type { RawDetails, RawMedia } from './schemas'
import type { z } from 'zod'
import type { catalogPageSchema } from './schemas'

const ENTITIES: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&#039;': "'", '&#39;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ', '&mdash;': '—', '&ndash;': '–', '&hellip;': '…' }

/** AniList descriptions contain light HTML; turn them into plain paragraphs. */
export function toParagraphs(html: string | null): string[] {
  if (!html) return []
  const text = html
    .replace(/<br\s*\/?>[ \t]*\n?/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[#\w]+;/g, (entity) => ENTITIES[entity] ?? entity)
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
}

export function mapMedia(raw: RawMedia): AnimeSummary {
  const romaji = raw.title.romaji ?? raw.title.english ?? raw.title.native ?? `#${raw.id}`
  return {
    id: raw.id,
    title: { romaji, english: raw.title.english, native: raw.title.native, display: raw.title.english ?? romaji },
    coverImage: { large: raw.coverImage?.large ?? '', color: raw.coverImage?.color ?? null },
    format: raw.format,
    status: raw.status,
    episodes: raw.episodes,
    duration: raw.duration,
    season: raw.season,
    seasonYear: raw.seasonYear,
    averageScore: raw.averageScore,
    popularity: raw.popularity ?? 0,
    genres: raw.genres ?? [],
    nextAiringEpisode: raw.nextAiringEpisode,
  }
}

function mapDate(raw: RawDetails['startDate']): FuzzyDate {
  return { year: raw?.year ?? null, month: raw?.month ?? null, day: raw?.day ?? null }
}

export function mapDetails(raw: RawDetails): AnimeDetails {
  return {
    ...mapMedia(raw),
    bannerImage: raw.bannerImage,
    description: toParagraphs(raw.description),
    countryOfOrigin: raw.countryOfOrigin,
    trending: raw.trending ?? 0,
    startDate: mapDate(raw.startDate),
    endDate: mapDate(raw.endDate),
    studios: raw.studios?.nodes.map((n) => n.name) ?? [],
    airingSchedule: raw.airingSchedule?.nodes ?? [],
  }
}

export function mapCatalogPage(raw: z.infer<typeof catalogPageSchema>): CatalogPageResult {
  const info = raw.Page.pageInfo
  const total = info.total ?? 0
  const perPage = info.perPage ?? raw.Page.media.length
  const fromTotal = perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : 1
  return {
    items: raw.Page.media.map(mapMedia),
    page: info.currentPage ?? 1,
    perPage,
    hasNextPage: info.hasNextPage ?? false,
    lastPage: Math.min(info.lastPage ?? fromTotal, fromTotal),
    total,
    totalCapped: total >= 5000,
  }
}
