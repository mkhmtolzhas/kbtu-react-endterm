import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildPlan, defaultPriority, releaseSchedule, type PlannerShow } from '@/features/planner/planner'
import { fromLocalDateKey } from '@/features/time/localDate'

const originalTz = process.env.TZ
beforeAll(() => { process.env.TZ = 'UTC' })
afterAll(() => { process.env.TZ = originalTz })

const sec = (iso: string) => Date.parse(iso) / 1000

function show(overrides: Partial<PlannerShow> & { animeId: number }): PlannerShow {
  return { title: `Show ${overrides.animeId}`, watched: 0, aired: 0, total: null, duration: 24, upcoming: [], ...overrides }
}

const monday = () => fromLocalDateKey('2026-12-07')

describe('buildPlan — reference scenario (SC-008)', () => {
  const shows = [
    show({ animeId: 1, title: 'A', watched: 0, aired: 4, total: 4 }),
    show({ animeId: 2, title: 'B', watched: 2, aired: 3, upcoming: [{ episode: 4, airingAt: sec('2026-12-09T12:00:00Z') }] }),
  ]
  const result = buildPlan({ shows, dailyMinutes: 60, weekdays: [0, 2], priority: defaultPriority(shows), startDate: monday() })

  it('produces the hand-calculated plan', () => {
    expect(result.kind).toBe('caughtUp')
    expect(result.caughtUpOn).toBe('2026-12-14')
    expect(result.days.map((d) => [d.date, d.items.map((i) => `${i.title}${i.episode}`)])).toEqual([
      ['2026-12-07', ['B3', 'A1']],
      ['2026-12-09', ['B4', 'A2']],
      ['2026-12-14', ['A3', 'A4']],
    ])
  })

  it('never exceeds the daily budget and only uses selected weekdays', () => {
    for (const day of result.days) {
      expect(day.totalMinutes).toBeLessThanOrEqual(60)
      expect([0, 2]).toContain((fromLocalDateKey(day.date).getDay() + 6) % 7)
    }
  })
})

describe('buildPlan — rules', () => {
  it('keeps each show in episode order', () => {
    const shows = [show({ animeId: 1, aired: 6, total: 6, watched: 1 })]
    const episodes = buildPlan({ shows, dailyMinutes: 50, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: [1], startDate: monday() }).days.flatMap((d) => d.items.map((i) => i.episode))
    expect(episodes).toEqual([2, 3, 4, 5, 6])
  })

  it('never schedules an episode before its release day', () => {
    const upcomingOnly = [show({ animeId: 1, aired: 0, total: 2, upcoming: [{ episode: 1, airingAt: sec('2026-12-10T08:00:00Z') }] })]
    expect(buildPlan({ shows: upcomingOnly, dailyMinutes: 120, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: [1], startDate: monday() }).kind).toBe('nothingBehind')

    const shows = [
      show({ animeId: 1, title: 'A', aired: 10, total: 10 }),
      show({ animeId: 2, title: 'B', aired: 0, total: 2, upcoming: [{ episode: 1, airingAt: sec('2026-12-10T08:00:00Z') }, { episode: 2, airingAt: sec('2026-12-17T08:00:00Z') }] }),
    ]
    const plan = buildPlan({ shows, dailyMinutes: 24, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: [2, 1], startDate: monday() })
    const bDays = plan.days.filter((d) => d.items.some((i) => i.animeId === 2)).map((d) => d.date)
    expect(bDays).toEqual(['2026-12-10', '2026-12-17'])
    expect(plan.caughtUpOn).toBe('2026-12-18')
  })

  it('schedules an over-long episode alone and flags it', () => {
    const shows = [show({ animeId: 1, aired: 2, total: 2, duration: 90 })]
    const result = buildPlan({ shows, dailyMinutes: 60, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: [1], startDate: monday() })
    expect(result.days.map((d) => d.items.length)).toEqual([1, 1])
    expect(result.days[0].items[0].overBudget).toBe(true)
  })

  it('assumes 24 minutes for unknown durations and flags them', () => {
    const shows = [show({ animeId: 1, aired: 1, total: 1, duration: null })]
    const item = buildPlan({ shows, dailyMinutes: 30, weekdays: [0], priority: [1], startDate: monday() }).days[0].items[0]
    expect(item).toMatchObject({ minutes: 24, estimated: true })
  })

  it('reports nothing behind', () => {
    expect(buildPlan({ shows: [show({ animeId: 1, aired: 3, watched: 3 })], dailyMinutes: 60, weekdays: [0], priority: [1], startDate: monday() })).toEqual({
      kind: 'nothingBehind',
      caughtUpOn: null,
      minDailyMinutes: null,
      days: [],
    })
    expect(buildPlan({ shows: [], dailyMinutes: 60, weekdays: [0], priority: [], startDate: monday() }).kind).toBe('nothingBehind')
  })

  it('reports never with the minimum daily time when new episodes outpace the budget', () => {
    const weekly = [show({ animeId: 1, aired: 10, watched: 0, total: null, upcoming: [{ episode: 11, airingAt: sec('2026-12-09T12:00:00Z') }] })]
    const result = buildPlan({ shows: weekly, dailyMinutes: 15, weekdays: [2], priority: [1], startDate: monday() })
    expect(result.kind).toBe('never')
    expect(result.caughtUpOn).toBeNull()
    expect(result.minDailyMinutes).toBe(48)
  })

  it('extrapolates weekly releases after the last known one', () => {
    const horizonEnd = sec('2027-12-07T00:00:00Z')
    const finite = releaseSchedule(show({ animeId: 1, aired: 1, total: 4, upcoming: [{ episode: 2, airingAt: sec('2026-12-08T12:00:00Z') }] }), horizonEnd)
    expect(finite).toEqual([sec('2026-12-08T12:00:00Z'), sec('2026-12-15T12:00:00Z'), sec('2026-12-22T12:00:00Z')])
    const open = releaseSchedule(show({ animeId: 1, aired: 1, total: null, upcoming: [{ episode: 2, airingAt: sec('2026-12-08T12:00:00Z') }] }), sec('2026-12-30T00:00:00Z'))
    expect(open).toHaveLength(4)
    expect(releaseSchedule(show({ animeId: 1, aired: 5, total: 5 }), horizonEnd)).toEqual([])
  })

  it('respects the priority order', () => {
    const shows = [show({ animeId: 1, aired: 2, total: 2 }), show({ animeId: 2, aired: 2, total: 2 })]
    const first = (priority: number[]) => buildPlan({ shows, dailyMinutes: 48, weekdays: [0, 1, 2, 3, 4, 5, 6], priority, startDate: monday() }).days[0].items.map((i) => i.animeId)
    expect(first([2, 1])).toEqual([2, 2])
    expect(first([1, 2])).toEqual([1, 1])
  })

  it('walks local calendar days across a DST change', () => {
    process.env.TZ = 'Europe/Berlin'
    try {
      const shows = [show({ animeId: 1, aired: 3, total: 3 })]
      const days = buildPlan({ shows, dailyMinutes: 30, weekdays: [0], priority: [1], startDate: fromLocalDateKey('2026-03-23') }).days.map((d) => d.date)
      expect(days).toEqual(['2026-03-23', '2026-03-30', '2026-04-06'])
    } finally {
      process.env.TZ = 'UTC'
    }
  })
})

describe('buildPlan — performance (SC-007)', () => {
  it('plans 30 shows in under a second, including the "never" search', () => {
    const shows = Array.from({ length: 30 }, (_, i) =>
      show({ animeId: i + 1, aired: 20 + i, watched: i, upcoming: [{ episode: 21 + i, airingAt: sec('2026-12-08T12:00:00Z') + i * 3600 }] }),
    )
    const t0 = performance.now()
    buildPlan({ shows, dailyMinutes: 60, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: defaultPriority(shows), startDate: monday() })
    buildPlan({ shows, dailyMinutes: 15, weekdays: [5], priority: defaultPriority(shows), startDate: monday() })
    expect(performance.now() - t0).toBeLessThan(1000)
  })
})
