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

export function episodesLabel(anime: Pick<AnimeSummary, 'episodes' | 'duration'>): string {
  const eps = anime.episodes ? `${anime.episodes} ep${anime.episodes === 1 ? '' : 's'}` : '? eps'
  return anime.duration ? `${eps} × ${anime.duration} min` : eps
}

export function scoreLabel(score: number | null): string | null {
  return score === null ? null : `${score}%`
}

export function fuzzyDateLabel(date: FuzzyDate): string | null {
  if (!date.year) return null
  if (!date.month) return String(date.year)
  return new Intl.DateTimeFormat(LOCALE, { year: 'numeric', month: 'short', ...(date.day ? { day: 'numeric' } : {}) }).format(new Date(date.year, date.month - 1, date.day ?? 1))
}
