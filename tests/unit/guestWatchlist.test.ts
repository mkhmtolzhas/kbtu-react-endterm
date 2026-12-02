import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mergeGuestList } from '@/features/watchlist/mergeGuest'
import { guestWatchlistStorage } from '@/services/storage/guestWatchlistStorage'
import type { WatchlistEntry } from '@/types'

function entry(animeId: number, overrides: Partial<WatchlistEntry> = {}): WatchlistEntry {
  return {
    animeId,
    snapshot: { title: `A${animeId}`, coverImage: '', format: 'TV', genres: ['Drama'], episodes: 12, duration: 24, season: 'FALL', seasonYear: 2026, status: 'RELEASING' },
    status: 'planning',
    watched: 0,
    score: null,
    notes: '',
    reminder: false,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  }
}

describe('mergeGuestList', () => {
  it('adds only titles missing from the account', () => {
    const result = mergeGuestList([entry(1), entry(2), entry(2, { watched: 5 }), entry(3)], [2])
    expect(result.map((e) => e.animeId)).toEqual([1, 3])
  })
})

describe('guestWatchlistStorage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips entries with dates', () => {
    guestWatchlistStorage.write([entry(1, { watched: 2, score: 7 })])
    const [read] = guestWatchlistStorage.read()
    expect(read).toMatchObject({ animeId: 1, watched: 2, score: 7 })
    expect(read.createdAt).toBeInstanceOf(Date)
  })

  it('treats corrupt JSON as empty', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem('nextep:guest-watchlist:v1', '{nope')
    expect(guestWatchlistStorage.read()).toEqual([])
    warn.mockRestore()
  })

  it('treats another version as empty', () => {
    localStorage.setItem('nextep:guest-watchlist:v1', JSON.stringify({ version: 2, items: {} }))
    expect(guestWatchlistStorage.read()).toEqual([])
  })

  it('drops invalid items', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    guestWatchlistStorage.write([entry(1)])
    const raw = JSON.parse(localStorage.getItem('nextep:guest-watchlist:v1')!)
    raw.items['2'] = { ...raw.items['1'], animeId: 2, score: 42 }
    localStorage.setItem('nextep:guest-watchlist:v1', JSON.stringify(raw))
    expect(guestWatchlistStorage.read().map((e) => e.animeId)).toEqual([1])
    warn.mockRestore()
  })

  it('clears', () => {
    guestWatchlistStorage.write([entry(1)])
    guestWatchlistStorage.clear()
    expect(guestWatchlistStorage.read()).toEqual([])
  })
})
