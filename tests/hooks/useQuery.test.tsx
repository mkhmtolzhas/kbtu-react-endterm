import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useDebounce } from '@/hooks/useDebounce'
import { useQuery } from '@/hooks/useQuery'
import type { Result } from '@/services/anilist/client'

function ok<T>(data: T): Result<T> {
  return { data, stale: false, savedAt: 0 }
}

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('emits only the last value after the delay', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: 'a' } })
    rerender({ v: 'ab' })
    rerender({ v: 'abc' })
    act(() => { vi.advanceTimersByTime(399) })
    expect(result.current).toBe('a')
    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current).toBe('abc')
  })
})

describe('useQuery', () => {
  it('stays idle for a null key', () => {
    const fetcher = vi.fn()
    const { result } = renderHook(() => useQuery(null, fetcher))
    expect(result.current.status).toBe('idle')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('does not refetch when the key is unchanged', async () => {
    const fetcher = vi.fn(async () => ok(1))
    const { result, rerender } = renderHook(({ k }) => useQuery(k, fetcher), { initialProps: { k: 'a' } })
    await vi.waitFor(() => expect(result.current.status).toBe('success'))
    rerender({ k: 'a' })
    rerender({ k: 'a' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('aborts the previous request when the key changes', async () => {
    const signals: AbortSignal[] = []
    const fetcher = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<Result<string>>(() => {})
    })
    const { rerender } = renderHook(({ k }) => useQuery(k, fetcher), { initialProps: { k: 'a' } })
    rerender({ k: 'b' })
    expect(signals[0].aborted).toBe(true)
    expect(signals[1].aborted).toBe(false)
  })

  it('discards an older response that resolves after a newer one', async () => {
    const resolvers: Record<string, (r: Result<string>) => void> = {}
    const fetcher = (key: string) => () => new Promise<Result<string>>((resolve) => { resolvers[key] = resolve })
    const { result, rerender } = renderHook(({ k }) => useQuery(k, fetcher(k)), { initialProps: { k: 'old' } })
    rerender({ k: 'new' })
    await act(async () => { resolvers.new(ok('new data')) })
    await act(async () => { resolvers.old(ok('old data')) })
    expect(result.current.data).toBe('new data')
    expect(result.current.status).toBe('success')
  })

  it('keeps previous data while loading when keepPrevious is set', async () => {
    let resolveSecond: (r: Result<number>) => void = () => {}
    const fetcher = vi.fn((signal: AbortSignal) => {
      void signal
      return fetcher.mock.calls.length === 1 ? Promise.resolve(ok(1)) : new Promise<Result<number>>((r) => { resolveSecond = r })
    })
    const { result, rerender } = renderHook(({ k }) => useQuery(k, fetcher, { keepPrevious: true }), { initialProps: { k: 'p1' } })
    await vi.waitFor(() => expect(result.current.data).toBe(1))
    rerender({ k: 'p2' })
    expect(result.current.status).toBe('loading')
    expect(result.current.data).toBe(1)
    await act(async () => { resolveSecond(ok(2)) })
    expect(result.current.data).toBe(2)
  })

  it('exposes errors and refetches on demand', async () => {
    let fail = true
    const fetcher = vi.fn(async () => {
      if (fail) throw new Error('boom')
      return ok('fine')
    })
    const { result } = renderHook(() => useQuery('k', fetcher))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error?.message).toBe('boom')
    fail = false
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(result.current.data).toBe('fine'))
  })
})
