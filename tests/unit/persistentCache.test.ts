import { beforeEach, describe, expect, it } from 'vitest'
import { createPersistentCache } from '@/services/cache/persistentCache'

const DAY = 24 * 60 * 60 * 1000
let dbCounter = 0

describe('persistentCache', () => {
  let now = 0
  let cache: ReturnType<typeof createPersistentCache>

  beforeEach(() => {
    now = 10 * DAY
    cache = createPersistentCache({ dbName: `test-cache-${++dbCounter}`, maxEntries: 3, now: () => now })
  })

  it('stores data with savedAt', async () => {
    await cache.put('a', { x: 1 })
    expect(await cache.get('a')).toEqual({ key: 'a', data: { x: 1 }, savedAt: now })
    expect(await cache.get('missing')).toBeUndefined()
  })

  it('prunes entries older than 7 days', async () => {
    await cache.put('old', 1)
    now += 7 * DAY + 1
    await cache.put('fresh', 2)
    await cache.prune()
    expect(await cache.get('old')).toBeUndefined()
    expect((await cache.get('fresh'))?.data).toBe(2)
  })

  it('keeps only the newest maxEntries', async () => {
    for (const key of ['a', 'b', 'c', 'd', 'e']) {
      await cache.put(key, key)
      now += 1000
    }
    await cache.prune()
    expect(await cache.get('a')).toBeUndefined()
    expect(await cache.get('b')).toBeUndefined()
    expect((await cache.get('e'))?.data).toBe('e')
    expect((await cache.get('c'))?.data).toBe('c')
  })
})
