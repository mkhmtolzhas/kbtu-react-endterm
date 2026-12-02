import { describe, expect, it, vi } from 'vitest'
import { requestKey, stableStringify } from '@/services/cache/requestKey'
import { createMemoryCache } from '@/services/cache/memoryCache'

describe('requestKey', () => {
  it('ignores object key order', () => {
    expect(requestKey('Op', { a: 1, b: [2, 3] })).toBe(requestKey('Op', { b: [2, 3], a: 1 }))
  })

  it('drops undefined, null, empty strings and empty arrays', () => {
    expect(requestKey('Op', { a: 1, b: undefined, c: null, d: '', e: [] })).toBe(requestKey('Op', { a: 1 }))
  })

  it('distinguishes operations and values', () => {
    expect(requestKey('A', { x: 1 })).not.toBe(requestKey('B', { x: 1 }))
    expect(requestKey('A', { x: 1 })).not.toBe(requestKey('A', { x: 2 }))
  })

  it('stringifies nested objects deterministically', () => {
    expect(stableStringify({ z: { b: 1, a: 2 }, y: [{ d: 1, c: 2 }] })).toBe('{"y":[{"c":2,"d":1}],"z":{"a":2,"b":1}}')
  })
})

describe('memoryCache', () => {
  it('returns values until the TTL passes', () => {
    let now = 1_000
    const cache = createMemoryCache<string>(5 * 60_000, () => now)
    cache.set('k', 'v')
    now += 5 * 60_000 - 1
    expect(cache.get('k')).toBe('v')
    now += 2
    expect(cache.get('k')).toBeUndefined()
  })

  it('works with fake timers through the default clock', () => {
    vi.useFakeTimers()
    const cache = createMemoryCache<number>(1000)
    cache.set('n', 1)
    vi.advanceTimersByTime(1001)
    expect(cache.get('n')).toBeUndefined()
    vi.useRealTimers()
  })
})
