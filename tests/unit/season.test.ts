import { describe, expect, it } from 'vitest'
import { currentSeason, parseSeasonRoute, shiftSeason } from '@/features/schedule/season'

describe('season helpers', () => {
  it.each([
    ['2026-01-15', 'WINTER', 2026],
    ['2026-04-01', 'SPRING', 2026],
    ['2026-07-31', 'SUMMER', 2026],
    ['2026-12-02', 'FALL', 2026],
  ])('%s is %s %d', (date, season, year) => {
    expect(currentSeason(new Date(`${date}T12:00:00`))).toEqual({ season, year })
  })

  it('shifts across the year boundary', () => {
    expect(shiftSeason({ season: 'FALL', year: 2026 }, 1)).toEqual({ season: 'WINTER', year: 2027 })
    expect(shiftSeason({ season: 'WINTER', year: 2026 }, -1)).toEqual({ season: 'FALL', year: 2025 })
  })

  it('parses route params', () => {
    expect(parseSeasonRoute('2026', 'fall')).toEqual({ season: 'FALL', year: 2026 })
    expect(parseSeasonRoute('2026', 'monsoon')).toBeNull()
    expect(parseSeasonRoute('1800', 'fall')).toBeNull()
    expect(parseSeasonRoute('abc', 'fall')).toBeNull()
  })
})
