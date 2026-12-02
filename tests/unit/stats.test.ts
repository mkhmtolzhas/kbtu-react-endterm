import { describe, expect, it } from 'vitest'
import { dashboardStats } from '@/features/dashboard/stats'
import type { WatchlistEntry } from '@/types'

function entry(animeId: number, overrides: Partial<WatchlistEntry> & { genres?: string[]; format?: 'TV' | 'MOVIE'; duration?: number | null; episodes?: number | null; airing?: 'FINISHED' | 'RELEASING' } = {}): WatchlistEntry {
  const { genres = ['Drama'], format = 'TV', duration = 24, episodes = 12, airing = 'FINISHED', ...rest } = overrides
  return {
    animeId,
    snapshot: { title: `A${animeId}`, coverImage: '', format, genres, episodes, duration, season: null, seasonYear: null, status: airing },
    status: 'watching',
    watched: 0,
    score: null,
    notes: '',
    reminder: false,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...rest,
  }
}

const list = [
  entry(1, { status: 'completed', watched: 12, score: 9, genres: ['Action', 'Drama'] }),
  entry(2, { status: 'watching', watched: 4, score: 6, duration: null, genres: ['Action'] }),
  entry(3, { status: 'planning', watched: 0, format: 'MOVIE', episodes: 1, duration: 100 }),
  entry(4, { status: 'dropped', watched: 2, score: null }),
]

describe('dashboardStats', () => {
  const result = dashboardStats(list, undefined)
  const stat = (id: string) => result.stats.find((s) => s.id === id)!

  it('computes the six statistics', () => {
    expect(stat('titles').value).toBe(4)
    expect(stat('episodes').value).toBe(18)
    expect(stat('hours').value).toBe(7.2)
    expect(stat('meanScore').value).toBe(7.5)
    expect(stat('completion').value).toBe(33)
    expect(stat('behind').value).toBe(8)
  })

  it('links each statistic to its records', () => {
    expect(stat('titles').href).toBe('/my-list')
    expect(stat('completion').href).toBe('/my-list?status=completed')
    expect(stat('behind').href).toBe('/planner')
  })

  it('breaks the list down by status, genre and format with links', () => {
    expect(result.byStatus.find((s) => s.key === 'dropped')).toEqual({ key: 'dropped', label: 'Dropped', count: 1, href: '/my-list?status=dropped' })
    expect(result.byGenre[0]).toEqual({ key: 'Drama', label: 'Drama', count: 3, href: '/my-list?genre=Drama' })
    expect(result.byGenre[1]).toMatchObject({ key: 'Action', count: 2 })
    expect(result.byFormat).toEqual([
      { key: 'TV', label: 'TV', count: 3, href: '/my-list?format=TV' },
      { key: 'MOVIE', label: 'Movie', count: 1, href: '/my-list?format=MOVIE' },
    ])
  })

  it('uses airing data for episodes behind', () => {
    const r = dashboardStats([entry(5, { airing: 'RELEASING', episodes: null, watched: 2 })], { 5: { animeId: 5, aired: 7, total: null, duration: 24, status: 'RELEASING', upcoming: [] } })
    expect(r.stats.find((s) => s.id === 'behind')!.value).toBe(5)
  })

  it('handles an empty list', () => {
    const empty = dashboardStats([], undefined)
    expect(empty.stats.find((s) => s.id === 'meanScore')!.value).toBeNull()
    expect(empty.stats.find((s) => s.id === 'completion')!.value).toBeNull()
    expect(empty.byGenre).toEqual([])
  })
})
