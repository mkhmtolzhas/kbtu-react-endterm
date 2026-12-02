import { describe, expect, it } from 'vitest'
import { nextReminder, releasedSince, upcomingReleases } from '@/features/reminders/reminders'
import type { AiringInfo, WatchlistEntry } from '@/types'

function entry(animeId: number, reminder: boolean, status: 'RELEASING' | 'FINISHED' = 'RELEASING'): WatchlistEntry {
  return {
    animeId,
    snapshot: { title: `A${animeId}`, coverImage: '', format: 'TV', genres: [], episodes: null, duration: 24, season: null, seasonYear: null, status },
    status: 'watching',
    watched: 0,
    score: null,
    notes: '',
    reminder,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }
}

function airing(animeId: number, upcoming: [number, number][]): AiringInfo {
  return { animeId, aired: 1, total: null, duration: 24, status: 'RELEASING', upcoming: upcoming.map(([episode, airingAt]) => ({ episode, airingAt })) }
}

const entries = [entry(1, true), entry(2, true), entry(3, false), entry(4, true, 'FINISHED')]
const data = { 1: airing(1, [[5, 500], [6, 1100]]), 2: airing(2, [[3, 300]]), 3: airing(3, [[9, 100]]), 4: airing(4, []) }

describe('reminders', () => {
  it('lists the next release of each reminded title by time', () => {
    expect(upcomingReleases(entries, data, 200).map((r) => [r.animeId, r.episode])).toEqual([
      [2, 3],
      [1, 5],
    ])
  })

  it('skips releases that are already out', () => {
    expect(upcomingReleases(entries, data, 600).map((r) => [r.animeId, r.episode])).toEqual([[1, 6]])
  })

  it('picks the nearest future reminded release', () => {
    expect(nextReminder(entries, data, 200)).toMatchObject({ animeId: 2, episode: 3, airingAt: 300 })
    expect(nextReminder(entries, data, 2000)).toBeNull()
  })

  it('finds releases of reminded titles while the app was closed', () => {
    const slots = [
      { animeId: 1, episode: 4, airingAt: 150 },
      { animeId: 3, episode: 8, airingAt: 160 },
      { animeId: 2, episode: 2, airingAt: 90 },
      { animeId: 1, episode: 5, airingAt: 500 },
    ]
    expect(releasedSince(entries, slots, 100, 400).map((r) => [r.animeId, r.episode])).toEqual([[1, 4]])
  })
})
