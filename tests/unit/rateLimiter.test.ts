import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRateLimiter } from '@/services/anilist/rateLimiter'

describe('rateLimiter', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs up to capacity immediately and queues the rest until the window frees', async () => {
    const limiter = createRateLimiter({ capacity: 2, windowMs: 60_000 })
    const done: number[] = []
    const run = (n: number) => limiter.schedule(async () => { done.push(n); return n })
    const all = Promise.all([run(1), run(2), run(3)])
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toEqual([1, 2])
    await vi.advanceTimersByTimeAsync(59_999)
    expect(done).toEqual([1, 2])
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toEqual([1, 2, 3])
    await expect(all).resolves.toEqual([1, 2, 3])
  })

  it('defaults to 28 requests per minute', async () => {
    const limiter = createRateLimiter()
    let count = 0
    for (let i = 0; i < 30; i++) void limiter.schedule(async () => { count++ })
    await vi.advanceTimersByTimeAsync(0)
    expect(count).toBe(28)
  })

  it('pauseUntil blocks every call until the given time', async () => {
    const limiter = createRateLimiter({ capacity: 10, windowMs: 60_000 })
    limiter.pauseUntil(Date.now() + 5000)
    let ran = false
    void limiter.schedule(async () => { ran = true })
    await vi.advanceTimersByTimeAsync(4999)
    expect(ran).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(ran).toBe(true)
  })

  it('rejects queued calls whose signal aborts', async () => {
    const limiter = createRateLimiter({ capacity: 1, windowMs: 60_000 })
    void limiter.schedule(async () => 1)
    const controller = new AbortController()
    const queued = limiter.schedule(async () => 2, controller.signal)
    controller.abort()
    await expect(queued).rejects.toMatchObject({ name: 'AbortError' })
  })
})
