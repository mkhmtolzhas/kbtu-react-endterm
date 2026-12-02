import { describe, expect, it } from 'vitest'
import { applyProgress, applyStatus, episodeInfoFromAnime, maxWatchable } from '@/features/watchlist/transitions'
import type { WatchlistEntry } from '@/types'
import { anime } from '../helpers'

function entry(overrides: Partial<WatchlistEntry> = {}): WatchlistEntry {
  return {
    animeId: 1,
    snapshot: { title: 'Show', coverImage: '', format: 'TV', genres: [], episodes: 12, duration: 24, season: null, seasonYear: null, status: 'FINISHED' },
    status: 'watching',
    watched: 0,
    score: null,
    notes: '',
    reminder: false,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
  }
}

const finished = { status: 'FINISHED' as const, total: 12, aired: 12 }
const airing = { status: 'RELEASING' as const, total: null, aired: 5 }

describe('maxWatchable', () => {
  it('uses the total for finished shows', () => expect(maxWatchable(finished)).toBe(12))
  it('uses episodes aired for airing shows', () => expect(maxWatchable(airing)).toBe(5))
  it('is 0 for unreleased shows', () => expect(maxWatchable({ status: 'NOT_YET_RELEASED', total: 12, aired: null })).toBe(0))
  it('falls back to the total or the hard cap when unknown', () => {
    expect(maxWatchable({ status: null, total: 24, aired: null })).toBe(24)
    expect(maxWatchable({ status: null, total: null, aired: null })).toBe(5000)
  })

  it('derives aired from the next airing episode', () => {
    expect(episodeInfoFromAnime(anime(1, { status: 'RELEASING', episodes: null, nextAiringEpisode: { episode: 8, airingAt: 0 } }))).toEqual({ status: 'RELEASING', total: null, aired: 7 })
    expect(episodeInfoFromAnime(anime(1, { status: 'FINISHED', episodes: 12 }))).toEqual({ status: 'FINISHED', total: 12, aired: 12 })
  })
})

describe('applyProgress', () => {
  it('planning → watching when an episode is logged', () => {
    const { entry: next, events } = applyProgress(entry({ status: 'planning' }), finished, 1)
    expect(next.status).toBe('watching')
    expect(events.map((e) => e.type)).toEqual(['episodeLogged', 'statusChanged'])
    expect(events[1].details).toEqual({ from: 'planning', to: 'watching' })
  })

  it('watching → completed on the final episode of a finished show', () => {
    const { entry: next, events } = applyProgress(entry({ watched: 11 }), finished, 12)
    expect(next.status).toBe('completed')
    expect(events.at(-1)).toMatchObject({ type: 'statusChanged', details: { from: 'watching', to: 'completed' } })
  })

  it('never auto-completes an airing show with unknown total', () => {
    expect(applyProgress(entry({ watched: 4 }), airing, 5).entry.status).toBe('watching')
  })

  it('completed → watching when progress goes down', () => {
    const { entry: next, events } = applyProgress(entry({ status: 'completed', watched: 12 }), finished, 10)
    expect(next.status).toBe('watching')
    expect(events.map((e) => e.type)).toEqual(['statusChanged'])
  })

  it('records the logged episode number', () => {
    expect(applyProgress(entry({ watched: 2 }), finished, 3).events[0]).toMatchObject({ type: 'episodeLogged', details: { episode: 3 }, animeId: 1, title: 'Show' })
  })
})

describe('applyStatus', () => {
  it('completed on a finished show fills progress', () => {
    const { entry: next } = applyStatus(entry({ watched: 3 }), finished, 'completed')
    expect(next.watched).toBe(12)
  })

  it('manual changes emit one statusChanged event', () => {
    const { entry: next, events } = applyStatus(entry(), finished, 'dropped')
    expect(next.status).toBe('dropped')
    expect(events).toEqual([{ type: 'statusChanged', animeId: 1, title: 'Show', details: { from: 'watching', to: 'dropped' } }])
  })

  it('no events when the status does not change', () => {
    expect(applyStatus(entry(), finished, 'watching').events).toEqual([])
  })
})
