import { requestKey } from '@/services/cache/requestKey'
import { createMemoryCache, type MemoryCache } from '@/services/cache/memoryCache'
import { persistentCache as defaultPersistent, type PersistentCache } from '@/services/cache/persistentCache'
import { createRateLimiter, type RateLimiter } from './rateLimiter'
import { ApiError, NotFoundError, OfflineError, RateLimitedError, abortError, isAbortError } from './errors'

export const ANILIST_ENDPOINT = 'https://graphql.anilist.co'

/** A response plus where it came from: `stale` means it was read from the offline store. */
export interface Result<T> {
  data: T
  stale: boolean
  savedAt: number
}

export interface Operation {
  name: string
  query: string
}

interface Deps {
  fetchFn?: typeof fetch
  memory?: MemoryCache<Result<unknown>>
  persistent?: Pick<PersistentCache, 'get' | 'put'>
  limiter?: RateLimiter
  endpoint?: string
  isOnline?: () => boolean
}

interface InFlight {
  promise: Promise<Result<unknown>>
  controller: AbortController
  waiting: number
}

interface GraphQLBody<T> {
  data?: T | null
  errors?: { message: string; status?: number }[]
}

export function createAnilistClient({
  fetchFn = (...args) => fetch(...args),
  memory = createMemoryCache<Result<unknown>>(),
  persistent = defaultPersistent,
  limiter = createRateLimiter(),
  endpoint = ANILIST_ENDPOINT,
  isOnline = () => typeof navigator === 'undefined' || navigator.onLine,
}: Deps = {}) {
  const inFlight = new Map<string, InFlight>()

  async function parse<T>(response: Response): Promise<T> {
    if (response.status === 429) {
      const reset = Number(response.headers.get('X-RateLimit-Reset'))
      const retryAt = Number.isFinite(reset) && reset > 0 ? Math.max(reset * 1000, Date.now() + 1000) : Date.now() + 60_000
      limiter.pauseUntil(retryAt)
      throw new RateLimitedError(retryAt)
    }
    let body: GraphQLBody<T>
    try {
      body = (await response.json()) as GraphQLBody<T>
    } catch {
      throw new ApiError(response.status)
    }
    if (response.status === 404 || body.errors?.some((e) => e.status === 404)) throw new NotFoundError()
    if (body.errors?.length) throw new ApiError(response.status, body.errors[0].message)
    if (!response.ok || body.data == null) throw new ApiError(response.status)
    return body.data
  }

  async function fromPersistent<T>(key: string, error: Error): Promise<Result<T>> {
    const hit = await persistent.get<T>(key)
    if (hit) return { data: hit.data, stale: true, savedAt: hit.savedAt }
    throw error
  }

  async function load<T>(op: Operation, variables: Record<string, unknown>, key: string, signal: AbortSignal): Promise<Result<T>> {
    if (!isOnline()) return fromPersistent<T>(key, new OfflineError())
    try {
      const data = await limiter.schedule(async () => {
        const response = await fetchFn(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ query: op.query, variables }),
          signal,
        })
        return parse<T>(response)
      }, signal)
      const result: Result<T> = { data, stale: false, savedAt: Date.now() }
      memory.set(key, result)
      void persistent.put(key, data)
      return result
    } catch (error) {
      if (isAbortError(error) || error instanceof NotFoundError) throw error
      if (error instanceof ApiError && error.status < 500) throw error
      const reason =
        error instanceof RateLimitedError || error instanceof ApiError
          ? error
          : isOnline()
            ? new ApiError(0, 'The anime database is not responding right now. Try again in a moment.')
            : new OfflineError()
      return fromPersistent<T>(key, reason)
    }
  }

  function attach<T>(key: string, entry: InFlight, signal?: AbortSignal): Promise<Result<T>> {
    entry.waiting++
    return new Promise<Result<T>>((resolve, reject) => {
      let settled = false
      const release = () => {
        if (settled) return
        settled = true
        entry.waiting--
        signal?.removeEventListener('abort', onAbort)
      }
      const onAbort = () => {
        if (settled) return
        release()
        if (entry.waiting === 0) {
          setTimeout(() => {
            if (entry.waiting > 0) return
            entry.controller.abort()
            if (inFlight.get(key) === entry) inFlight.delete(key)
          }, 0)
        }
        reject(abortError())
      }
      if (signal?.aborted) return onAbort()
      signal?.addEventListener('abort', onAbort, { once: true })
      entry.promise.then(
        (value) => {
          if (settled) return
          release()
          resolve(value as Result<T>)
        },
        (error: unknown) => {
          if (settled) return
          release()
          reject(error)
        },
      )
    })
  }

  /** Memory cache → shared in-flight request → rate limiter → network → offline store fallback. */
  function request<T>(op: Operation, variables: Record<string, unknown> = {}, { signal }: { signal?: AbortSignal } = {}): Promise<Result<T>> {
    const key = requestKey(op.name, variables)
    const cached = memory.get(key)
    if (cached) return Promise.resolve(cached as Result<T>)
    let entry = inFlight.get(key)
    if (!entry) {
      const controller = new AbortController()
      const created: InFlight = { controller, waiting: 0, promise: Promise.resolve() as unknown as Promise<Result<unknown>> }
      created.promise = load<unknown>(op, variables, key, controller.signal).finally(() => {
        if (inFlight.get(key) === created) inFlight.delete(key)
      })
      created.promise.catch(() => {})
      inFlight.set(key, created)
      entry = created
    }
    return attach<T>(key, entry, signal)
  }

  return { request }
}

export const anilistClient = createAnilistClient()
