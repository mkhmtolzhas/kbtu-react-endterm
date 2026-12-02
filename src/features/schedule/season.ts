import { SEASONS, type Season } from '@/services/anilist/types'
import { FIRST_YEAR } from '@/services/anilist/constants'

export interface SeasonRef {
  season: Season
  year: number
}

export function currentSeason(now: Date = new Date()): SeasonRef {
  const month = now.getMonth()
  return { season: SEASONS[Math.floor(month / 3)], year: now.getFullYear() }
}

export function shiftSeason(ref: SeasonRef, delta: number): SeasonRef {
  const index = ref.year * 4 + SEASONS.indexOf(ref.season) + delta
  return { season: SEASONS[((index % 4) + 4) % 4], year: Math.floor(index / 4) }
}

export function parseSeasonRoute(year: string | undefined, season: string | undefined): SeasonRef | null {
  const upper = season?.toUpperCase()
  if (!year || !/^\d{4}$/.test(year) || !upper || !(SEASONS as readonly string[]).includes(upper)) return null
  const y = Number(year)
  if (y < FIRST_YEAR || y > new Date().getFullYear() + 2) return null
  return { season: upper as Season, year: y }
}

export function seasonPath(ref: SeasonRef): string {
  return `/seasons/${ref.year}/${ref.season.toLowerCase()}`
}
