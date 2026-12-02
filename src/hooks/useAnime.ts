import { useCallback, useMemo } from 'react'
import { catalogService } from '@/services/anilist/catalogService'
import { toCatalogVariables, type CatalogQuery } from '@/services/anilist/catalogParams'
import { requestKey } from '@/services/cache/requestKey'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'

export function useAnimeSearch(query: CatalogQuery) {
  const key = useMemo(() => requestKey('CatalogPage', toCatalogVariables(query)), [query])
  const fetcher = useCallback((signal: AbortSignal) => catalogService.search(query, signal), [query])
  const state = useQuery(key, fetcher, { keepPrevious: true })
  useRefetchOnReconnect(state.refetch)
  return state
}

export function useAnimeDetails(id: string | undefined) {
  const key = id ? `AnimeDetails:${id}` : null
  const fetcher = useCallback((signal: AbortSignal) => catalogService.getDetails(id, signal), [id])
  const state = useQuery(key, fetcher)
  useRefetchOnReconnect(state.refetch)
  return state
}
