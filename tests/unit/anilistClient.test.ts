import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAnilistClient } from '@/services/anilist/client'
import { createMemoryCache } from '@/services/cache/memoryCache'
import { createRateLimiter } from '@/services/anilist/rateLimiter'
import { ApiError, NotFoundError, OfflineError, RateLimitedError } from '@/services/anilist/errors'
import type { CachedResponse, PersistentCache } from '@/services/cache/persistentCache'

const op = { name: 'TestOp', query: 'query TestOp { x }' }

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' }, ...init })
}

function memoryPersistent() {
  const store = new Map<string, CachedResponse<unknown>>()
  return {
    store,
    get: vi.fn(async (key: string) => store.get(key)),
    put: vi.fn(async (key: string, data: unknown) => { store.set(key, { key, data, savedAt: 42 }) }),
    prune: vi.fn(async () => {}),
  }
}

describe('anilistClient', () => {
  let fetchFn: ReturnType<typeof vi.fn>
  let persistent: ReturnType<typeof memoryPersistent>
  let client: ReturnType<typeof createAnilistClient>

  beforeEach(() => {
    fetchFn = vi.fn()
    persistent = memoryPersistent()
    client = createAnilistClient({
      fetchFn: fetchFn as unknown as typeof fetch,
      memory: createMemoryCache(),
      persistent: persistent as unknown as Pick<PersistentCache, 'get' | 'put'>,
      limiter: createRateLimiter({ capacity: 100 }),
      isOnline: () => true,
    })
  })

  it('shares one fetch between identical concurrent calls', async () => {
    fetchFn.mockResolvedValue(jsonResponse({ data: { x: 1 } }))
    const [a, b] = await Promise.all([client.request(op, { id: 1 }), client.request(op, { id: 1 })])
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(a.data).toEqual({ x: 1 })
    expect(b.stale).toBe(false)
  })

  it('serves memory hits without fetching', async () => {
    fetchFn.mockResolvedValue(jsonResponse({ data: { x: 1 } }))
    await client.request(op, { id: 1 })
    await client.request(op, { id: 1 })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('maps 404 to NotFoundError', async () => {
    fetchFn.mockResolvedValue(jsonResponse({ errors: [{ message: 'Not Found.', status: 404 }], data: { Media: null } }, { status: 404 }))
    await expect(client.request(op, { id: 9 })).rejects.toBeInstanceOf(NotFoundError)
  })

  it('maps 429 to RateLimitedError using X-RateLimit-Reset', async () => {
    fetchFn.mockResolvedValue(new Response('{}', { status: 429, headers: { 'X-RateLimit-Reset': '2000000000' } }))
    const error = await client.request(op, { id: 2 }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(RateLimitedError)
    expect((error as RateLimitedError).retryAt).toBe(2_000_000_000_000)
  })

  it('falls back to a 60 s back-off when no reset header is readable', async () => {
    const before = Date.now()
    fetchFn.mockResolvedValue(new Response('{}', { status: 429 }))
    const error = (await client.request(op, { id: 3 }).catch((e: unknown) => e)) as RateLimitedError
    expect(error.retryAt).toBeGreaterThanOrEqual(before + 60_000)
  })

  it('returns a stale persisted copy when the network fails', async () => {
    persistent.store.set('TestOp{"id":4}', { key: 'TestOp{"id":4}', data: { x: 'old' }, savedAt: 7 })
    fetchFn.mockRejectedValue(new TypeError('Failed to fetch'))
    const result = await client.request(op, { id: 4 })
    expect(result).toEqual({ data: { x: 'old' }, stale: true, savedAt: 7 })
  })

  it('throws ApiError (not offline) when fetch fails while the browser is online', async () => {
    fetchFn.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(client.request(op, { id: 5 })).rejects.toBeInstanceOf(ApiError)
  })

  it('throws OfflineError when fetch fails and the browser went offline', async () => {
    let online = true
    const flaky = createAnilistClient({
      fetchFn: (async () => {
        online = false
        throw new TypeError('Failed to fetch')
      }) as unknown as typeof fetch,
      memory: createMemoryCache(),
      persistent: persistent as unknown as Pick<PersistentCache, 'get' | 'put'>,
      limiter: createRateLimiter({ capacity: 100 }),
      isOnline: () => online,
    })
    await expect(flaky.request(op, { id: 55 })).rejects.toBeInstanceOf(OfflineError)
  })

  it('persists successful responses', async () => {
    fetchFn.mockResolvedValue(jsonResponse({ data: { x: 6 } }))
    await client.request(op, { id: 6 })
    expect(persistent.put).toHaveBeenCalledWith('TestOp{"id":6}', { x: 6 })
  })

  it('maps GraphQL errors to ApiError', async () => {
    fetchFn.mockResolvedValue(jsonResponse({ errors: [{ message: 'Bad', status: 400 }] }, { status: 400 }))
    await expect(client.request(op, { id: 7 })).rejects.toBeInstanceOf(ApiError)
  })

  it('rejects with AbortError when the caller aborts', async () => {
    fetchFn.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    }))
    const controller = new AbortController()
    const pending = client.request(op, { id: 8 }, { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('goes straight to the persisted copy when the browser is offline', async () => {
    const offlineClient = createAnilistClient({
      fetchFn: fetchFn as unknown as typeof fetch,
      memory: createMemoryCache(),
      persistent: persistent as unknown as Pick<PersistentCache, 'get' | 'put'>,
      limiter: createRateLimiter({ capacity: 100 }),
      isOnline: () => false,
    })
    persistent.store.set('TestOp{"id":9}', { key: 'TestOp{"id":9}', data: 1, savedAt: 1 })
    await expect(offlineClient.request(op, { id: 9 })).resolves.toMatchObject({ stale: true })
    await expect(offlineClient.request(op, { id: 10 })).rejects.toBeInstanceOf(OfflineError)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
