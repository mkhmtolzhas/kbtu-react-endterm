import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCountdown } from '@/hooks/useCountdown'

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-02T00:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('ticks every second and reports done at the target', () => {
    const target = Date.now() / 1000 + 90_061
    const { result } = renderHook(() => useCountdown(target))
    expect(result.current).toMatchObject({ days: 1, hours: 1, minutes: 1, seconds: 1, done: false })
    act(() => { vi.advanceTimersByTime(1000) })
    expect(result.current.seconds).toBe(0)
    act(() => { vi.advanceTimersByTime(90_060_000) })
    expect(result.current.done).toBe(true)
  })

  it('clears its interval on unmount', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    const { unmount } = renderHook(() => useCountdown(Date.now() / 1000 + 100))
    unmount()
    expect(clearSpy).toHaveBeenCalled()
  })

  it('is done immediately for a null target', () => {
    const { result } = renderHook(() => useCountdown(null))
    expect(result.current.done).toBe(true)
  })
})
