import { afterAll, describe, expect, it } from 'vitest'
import { groupByLocalDay, parseScheduleParams, toScheduleParams, weekWindow } from '@/features/schedule/week'
import type { AiringSlot } from '@/types'
import { anime } from '../helpers'

const originalTz = process.env.TZ
afterAll(() => { process.env.TZ = originalTz })

function inZone<T>(tz: string, fn: () => T): T {
  process.env.TZ = tz
  try {
    return fn()
  } finally {
    process.env.TZ = originalTz
  }
}

const slot = (id: number, iso: string): AiringSlot => ({ id, episode: 1, airingAt: Date.parse(iso) / 1000, anime: anime(id) })

describe('weekWindow', () => {
  it('spans local Monday 00:00 to the next Monday', () => {
    inZone('UTC', () => {
      const w = weekWindow(0, new Date('2026-12-02T15:00:00Z'))
      expect(w.from).toBe(Date.parse('2026-11-30T00:00:00Z') / 1000)
      expect(w.to).toBe(Date.parse('2026-12-07T00:00:00Z') / 1000)
      expect(w.days).toHaveLength(7)
      expect(w.days[0]).toBe('2026-11-30')
    })
  })

  it('shifts by whole weeks', () => {
    inZone('UTC', () => {
      expect(weekWindow(1, new Date('2026-12-02T15:00:00Z')).days[0]).toBe('2026-12-07')
      expect(weekWindow(-1, new Date('2026-12-02T15:00:00Z')).days[0]).toBe('2026-11-23')
    })
  })
})

describe('groupByLocalDay', () => {
  const slots = [slot(1, '2026-12-06T23:30:00Z'), slot(2, '2026-12-01T10:00:00Z')]

  it.each([
    ['Europe/Berlin', '2026-12-07', 1],
    ['America/New_York', '2026-12-06', 1],
    ['Asia/Kolkata', '2026-12-07', 1],
  ])('places a near-midnight slot on the right local day in %s', (tz, day, id) => {
    inZone(tz, () => {
      const groups = groupByLocalDay(slots)
      expect(groups.get(day)?.map((s) => s.anime.id)).toContain(id)
    })
  })

  it('sorts slots by time within a day', () => {
    inZone('UTC', () => {
      const groups = groupByLocalDay([slot(1, '2026-12-01T12:00:00Z'), slot(2, '2026-12-01T08:00:00Z')])
      expect(groups.get('2026-12-01')?.map((s) => s.anime.id)).toEqual([2, 1])
    })
  })
})

describe('schedule params', () => {
  it('clamps week to −4…4 and reads mine', () => {
    expect(parseScheduleParams(new URLSearchParams('week=9&mine=1'))).toEqual({ week: 0, mine: true })
    expect(parseScheduleParams(new URLSearchParams('week=-3'))).toEqual({ week: -3, mine: false })
    expect(toScheduleParams({ week: 0, mine: false }).toString()).toBe('')
    expect(toScheduleParams({ week: 2, mine: true }).toString()).toBe('week=2&mine=1')
  })
})
