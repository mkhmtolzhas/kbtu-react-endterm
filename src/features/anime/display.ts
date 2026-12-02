import { FORMAT_LABELS, SEASON_LABELS, STATUS_LABELS } from '@/services/anilist/constants'
import { LOCALE } from '@/features/time/localDate'
import type { AiringStatus, AnimeSummary, FuzzyDate } from '@/services/anilist/types'

export function formatLabel(anime: Pick<AnimeSummary, 'format'>): string {
  return anime.format ? FORMAT_LABELS[anime.format] : 'Unknown format'
}

export function statusLabel(status: AiringStatus | null): string {
  return status ? STATUS_LABELS[status] : 'Unknown'
}

export function seasonLabel(anime: Pick<AnimeSummary, 'season' | 'seasonYear'>): string | null {
  if (!anime.season && !anime.seasonYear) return null
  return [anime.season ? SEASON_LABELS[anime.season] : null, anime.seasonYear].filter(Boolean).join(' ')
}

/** Episode count, or "Ongoing" / "TBA eps" when AniList doesn't know it yet. */
export function episodeCountLabel(anime: Pick<AnimeSummary, 'episodes' | 'status'>): string {
  if (anime.episodes) return `${anime.episodes} ep${anime.episodes === 1 ? '' : 's'}`
  return anime.status === 'RELEASING' || anime.status === 'HIATUS' ? 'Ongoing' : 'TBA eps'
}

export function episodesLabel(anime: Pick<AnimeSummary, 'episodes' | 'duration' | 'status'>): string {
  const count = episodeCountLabel(anime)
  if (!anime.duration) return count
  return anime.episodes ? `${count} × ${anime.duration} min` : `${count} · ${anime.duration} min/ep`
}

export function scoreLabel(score: number | null): string | null {
  return score === null ? null : `${score}%`
}

export function fuzzyDateLabel(date: FuzzyDate): string | null {
  if (!date.year) return null
  if (!date.month) return String(date.year)
  return new Intl.DateTimeFormat(LOCALE, { year: 'numeric', month: 'short', ...(date.day ? { day: 'numeric' } : {}) }).format(new Date(date.year, date.month - 1, date.day ?? 1))
}
