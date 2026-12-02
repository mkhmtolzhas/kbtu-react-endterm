import { useCallback, useMemo } from 'react'
import { airingService, normaliseIds } from '@/services/anilist/airingService'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'

/** Airing data (episodes aired, upcoming releases) for a set of titles, in one shared request. */
export function useAiringInfo(ids: number[]) {
  const sorted = useMemo(() => normaliseIds(ids), [ids])
  const key = sorted.length ? `AiringForIds:${sorted.join(',')}` : null
  const fetcher = useCallback((signal: AbortSignal) => airingService.getAiring(sorted, signal), [sorted])
  const state = useQuery(key, fetcher, { keepPrevious: true })
  useRefetchOnReconnect(state.refetch)
  return state
}
