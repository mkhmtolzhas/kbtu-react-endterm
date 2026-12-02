import { useCallback, useEffect, useRef, useState } from 'react'
import type { Result } from '@/types'

export type QueryStatus = 'idle' | 'loading' | 'success' | 'error'

export interface QueryState<T> {
  data: T | undefined
  error: Error | null
  status: QueryStatus
  stale: boolean
  savedAt: number | null
  refetch: () => void
}

interface Settled<T> {
  key: string
  run: number
  data?: T
  error: Error | null
  stale: boolean
  savedAt: number | null
}

function isAbort(error: unknown) {
  return error instanceof Error && error.name === 'AbortError'
}

/**
 * Loads data for `key`. A new key aborts the previous request; a response is only committed if it
 * belongs to the latest request (request id guard), so slow old responses never overwrite new ones.
 */
export function useQuery<T>(
  key: string | null,
  fetcher: (signal: AbortSignal) => Promise<Result<T>>,
  { keepPrevious = false }: { keepPrevious?: boolean } = {},
): QueryState<T> {
  const [run, setRun] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const fetcherRef = useRef(fetcher)
  const requestId = useRef(0)

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    if (key === null) return
    const id = ++requestId.current
    const controller = new AbortController()
    fetcherRef.current(controller.signal).then(
      (result) => {
        if (id !== requestId.current) return
        setSettled({ key, run, data: result.data, error: null, stale: result.stale, savedAt: result.savedAt })
      },
      (error: unknown) => {
        if (id !== requestId.current || isAbort(error)) return
        setSettled({ key, run, error: error instanceof Error ? error : new Error(String(error)), stale: false, savedAt: null })
      },
    )
    return () => controller.abort()
  }, [key, run])

  const refetch = useCallback(() => setRun((n) => n + 1), [])

  if (key === null) return { data: undefined, error: null, status: 'idle', stale: false, savedAt: null, refetch }

  const current = settled?.key === key && settled.run === run
  if (current) {
    return {
      data: settled.data,
      error: settled.error,
      status: settled.error ? 'error' : 'success',
      stale: settled.stale,
      savedAt: settled.savedAt,
      refetch,
    }
  }
  const showPrevious = settled && (keepPrevious || settled.key === key)
  return {
    data: showPrevious ? settled.data : undefined,
    error: null,
    status: 'loading',
    stale: showPrevious ? settled.stale : false,
    savedAt: showPrevious ? settled.savedAt : null,
    refetch,
  }
}
