import { afterAll, describe, expect, it } from 'vitest'
import { addLocalDays, fromLocalDateKey, startOfLocalWeek, toLocalDateKey, toUnixSeconds, weekdayIndex } from '@/features/time/localDate'

const originalTz = process.env.TZ

function inZone<T>(tz: string, fn: () => T): T {
  process.env.TZ = tz
  try {
    return fn()
  } finally {
    process.env.TZ = originalTz
  }
}

afterAll(() => {
  process.env.TZ = originalTz
})

describe('localDate', () => {
  it('builds keys from local components', () => {
    inZone('Asia/Almaty', () => {
      expect(toLocalDateKey(new Date('2026-12-01T20:30:00Z'))).toBe('2026-12-02')
    })
  })

  it('adds days across a DST change without drifting', () => {
    inZone('Europe/Berlin', () => {
      const start = fromLocalDateKey('2026-03-28')
      const next = addLocalDays(start, 1)
      const after = addLocalDays(start, 2)
      expect(toLocalDateKey(next)).toBe('2026-03-29')
      expect(toLocalDateKey(after)).toBe('2026-03-30')
      expect(after.getHours()).toBe(0)
      expect(toUnixSeconds(addLocalDays(start, 2)) - toUnixSeconds(start)).toBe(47 * 3600)
    })
  })

  it('handles non-hour offsets', () => {
    inZone('Asia/Kolkata', () => {
      const instant = new Date('2026-12-06T19:00:00Z')
      expect(toLocalDateKey(instant)).toBe('2026-12-07')
      expect(weekdayIndex(instant)).toBe(0)
      expect(toLocalDateKey(startOfLocalWeek(instant))).toBe('2026-12-07')
    })
  })

  it('starts weeks on Monday', () => {
    inZone('UTC', () => {
      expect(toLocalDateKey(startOfLocalWeek(new Date('2026-12-06T12:00:00Z')))).toBe('2026-11-30')
      expect(toLocalDateKey(startOfLocalWeek(new Date('2026-11-30T00:00:00Z')))).toBe('2026-11-30')
    })
  })
})
