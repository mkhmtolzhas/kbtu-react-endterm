import { useCallback } from 'react'
import { catalogService } from '@/services/anilist/catalogService'
import type { SeasonRef } from '@/features/schedule/season'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'

export function useSeason(ref: SeasonRef | null, page = 1) {
  const key = ref ? `SeasonPage:${ref.year}:${ref.season}:${page}` : null
  const fetcher = useCallback((signal: AbortSignal) => catalogService.getSeason(ref!.year, ref!.season, page, signal), [ref, page])
  const state = useQuery(key, fetcher)
  useRefetchOnReconnect(state.refetch)
  return state
}

export function useTrendingThisSeason(ref: SeasonRef) {
  const fetcher = useCallback((signal: AbortSignal) => catalogService.getTrending(ref.year, ref.season, signal), [ref])
  const state = useQuery(`Trending:${ref.year}:${ref.season}`, fetcher)
  useRefetchOnReconnect(state.refetch)
  return state
}
