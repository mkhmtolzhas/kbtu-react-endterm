import { abortError } from './errors'

interface Options {
  capacity?: number
  windowMs?: number
}

interface Job {
  run: () => void
  signal?: AbortSignal
  reject: (error: unknown) => void
}

export interface RateLimiter {
  schedule<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T>
  pauseUntil(epochMs: number): void
}

/** Sliding-window limiter: at most `capacity` calls per `windowMs`; a 429 pauses everything until reset. */
export function createRateLimiter({ capacity = 28, windowMs = 60_000 }: Options = {}): RateLimiter {
  const started: number[] = []
  const queue: Job[] = []
  let pausedUntil = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  function waitTime(now: number): number {
    while (started.length && started[0] <= now - windowMs) started.shift()
    const untilPause = Math.max(0, pausedUntil - now)
    const untilSlot = started.length < capacity ? 0 : started[0] + windowMs - now
    return Math.max(untilPause, untilSlot)
  }

  function drain() {
    timer = null
    while (queue.length) {
      const now = Date.now()
      const wait = waitTime(now)
      if (wait > 0) {
        timer = setTimeout(drain, wait)
        return
      }
      const job = queue.shift()!
      started.push(now)
      job.run()
    }
  }

  return {
    schedule<T>(fn: () => Promise<T>, signal?: AbortSignal) {
      return new Promise<T>((resolve, reject) => {
        if (signal?.aborted) return reject(abortError())
        const job: Job = {
          signal,
          reject,
          run: () => {
            signal?.removeEventListener('abort', onAbort)
            fn().then(resolve, reject)
          },
        }
        const onAbort = () => {
          const index = queue.indexOf(job)
          if (index >= 0) {
            queue.splice(index, 1)
            reject(abortError())
          }
        }
        signal?.addEventListener('abort', onAbort, { once: true })
        queue.push(job)
        if (!timer) drain()
      })
    },
    pauseUntil(epochMs: number) {
      pausedUntil = Math.max(pausedUntil, epochMs)
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (queue.length) drain()
    },
  }
}
