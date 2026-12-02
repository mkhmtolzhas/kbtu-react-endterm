import { describe, expect, it } from 'vitest'
import { catchUpStats } from '@/features/watchlist/catchUp'
import { defaultPriority } from '@/features/planner/planner'
import type { WatchlistEntry } from '@/types'

function entry(overrides: Partial<WatchlistEntry> = {}): WatchlistEntry {
  return {
    animeId: 1,
    snapshot: { title: 'S', coverImage: '', format: 'TV', genres: [], episodes: 12, duration: 23, season: null, seasonYear: null, status: 'RELEASING' },
    status: 'watching',
    watched: 2,
    score: null,
    notes: '',
    reminder: false,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
  }
}

describe('catchUpStats', () => {
  it('uses airing data for aired episodes', () => {
    expect(catchUpStats(entry(), { animeId: 1, aired: 7, total: 12, duration: 23, status: 'RELEASING', upcoming: [] })).toEqual({ aired: 7, behind: 5, minutesBehind: 115, durationEstimated: false })
  })

  it('uses the total for finished shows without airing data', () => {
    expect(catchUpStats(entry({ snapshot: { ...entry().snapshot, status: 'FINISHED', duration: null } }))).toMatchObject({ aired: 12, behind: 10, minutesBehind: 240, durationEstimated: true })
  })

  it('reports 0 behind when aired is unknown', () => {
    expect(catchUpStats(entry()).behind).toBe(0)
  })
})

describe('defaultPriority', () => {
  it('orders by fewest behind, then earliest next release', () => {
    const shows = [
      { animeId: 1, title: '', watched: 0, aired: 5, total: null, duration: 24, upcoming: [] },
      { animeId: 2, title: '', watched: 3, aired: 5, total: null, duration: 24, upcoming: [{ episode: 6, airingAt: 200 }] },
      { animeId: 3, title: '', watched: 3, aired: 5, total: null, duration: 24, upcoming: [{ episode: 6, airingAt: 100 }] },
    ]
    expect(defaultPriority(shows)).toEqual([3, 2, 1])
  })
})
