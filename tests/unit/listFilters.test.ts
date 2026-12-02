import { describe, expect, it } from 'vitest'
import { DEFAULT_MY_LIST_QUERY, filterEntries, parseMyListParams, sortEntries, toMyListParams } from '@/features/watchlist/listFilters'
import type { WatchlistEntry } from '@/types'

function entry(animeId: number, title: string, overrides: Partial<WatchlistEntry> = {}): WatchlistEntry {
  return {
    animeId,
    snapshot: { title, coverImage: '', format: 'TV', genres: ['Drama'], episodes: 12, duration: 24, season: null, seasonYear: null, status: 'RELEASING' },
    status: 'watching',
    watched: 0,
    score: null,
    notes: '',
    reminder: false,
    createdAt: new Date(0),
    updatedAt: new Date(animeId * 1000),
    ...overrides,
  }
}

const list = [
  entry(1, 'Bravo', { status: 'completed' }),
  entry(2, 'alpha', { snapshot: { title: 'alpha', coverImage: '', format: 'MOVIE', genres: ['Action'], episodes: 1, duration: 100, season: null, seasonYear: null, status: 'FINISHED' } }),
  entry(3, 'Charlie', { status: 'dropped' }),
]

describe('my list params', () => {
  it('parses and serialises', () => {
    const q = parseMyListParams(new URLSearchParams('status=dropped&genre=Action&format=MOVIE&sort=-behind'))
    expect(q).toEqual({ status: 'dropped', genre: 'Action', format: 'MOVIE', sort: '-behind' })
    expect(toMyListParams(q).toString()).toBe('status=dropped&genre=Action&format=MOVIE&sort=-behind')
  })

  it('drops invalid values and defaults', () => {
    expect(parseMyListParams(new URLSearchParams('status=binge&format=X&sort=?'))).toEqual(DEFAULT_MY_LIST_QUERY)
    expect(toMyListParams(DEFAULT_MY_LIST_QUERY).toString()).toBe('')
  })
})

describe('filterEntries', () => {
  it('filters by status, genre and format', () => {
    expect(filterEntries(list, { ...DEFAULT_MY_LIST_QUERY, status: 'dropped' }).map((e) => e.animeId)).toEqual([3])
    expect(filterEntries(list, { ...DEFAULT_MY_LIST_QUERY, genre: 'Action' }).map((e) => e.animeId)).toEqual([2])
    expect(filterEntries(list, { ...DEFAULT_MY_LIST_QUERY, format: 'TV' }).map((e) => e.animeId)).toEqual([1, 3])
  })
})

describe('sortEntries', () => {
  it('sorts by title case-insensitively', () => {
    expect(sortEntries(list, 'title', () => 0).map((e) => e.animeId)).toEqual([2, 1, 3])
  })
  it('sorts by last updated', () => {
    expect(sortEntries(list, '-updated', () => 0).map((e) => e.animeId)).toEqual([3, 2, 1])
  })
  it('sorts by episodes behind', () => {
    const behind: Record<number, number> = { 1: 0, 2: 5, 3: 2 }
    expect(sortEntries(list, '-behind', (e) => behind[e.animeId]).map((e) => e.animeId)).toEqual([2, 3, 1])
  })
})
