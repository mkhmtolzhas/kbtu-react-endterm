import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { catchUpStats } from '@/features/watchlist/catchUp'
import { filterEntries, parseMyListParams, sortEntries, toMyListParams, type MyListQuery } from '@/features/watchlist/listFilters'
import { episodeInfoFromEntry } from '@/features/watchlist/transitions'
import { WATCH_STATUSES, type WatchStatus, type WatchlistEntry } from '@/types'
import { useAiringInfo } from './useAiringInfo'
import { useWatchlist } from './useWatchlist'

export function useMyListParams() {
  const [params, setParams] = useSearchParams()
  const raw = params.toString()
  const query = useMemo(() => parseMyListParams(new URLSearchParams(raw)), [raw])
  const setQuery = useCallback((patch: Partial<MyListQuery>) => setParams((current) => toMyListParams({ ...parseMyListParams(current), ...patch })), [setParams])
  return { query, setQuery }
}

/** Ids of entries whose airing data can change (everything not finished). */
export function useLiveAiring(entries: WatchlistEntry[]) {
  const ids = useMemo(() => entries.filter((e) => e.snapshot.status !== 'FINISHED').map((e) => e.animeId), [entries])
  return useAiringInfo(ids)
}

export function useFilteredWatchlist() {
  const watchlist = useWatchlist()
  const { query, setQuery } = useMyListParams()
  const airing = useLiveAiring(watchlist.entries)
  const airingData = airing.data

  const statsOf = useCallback((entry: WatchlistEntry) => catchUpStats(entry, airingData?.[entry.animeId]), [airingData])
  const infoOf = useCallback((entry: WatchlistEntry) => episodeInfoFromEntry(entry.snapshot, airingData?.[entry.animeId]), [airingData])

  const visible = useMemo(
    () => sortEntries(filterEntries(watchlist.entries, query), query.sort, (e) => statsOf(e).behind),
    [watchlist.entries, query, statsOf],
  )

  const counts = useMemo(() => {
    const result = { all: watchlist.entries.length } as Record<WatchStatus | 'all', number>
    for (const s of WATCH_STATUSES) result[s] = 0
    for (const e of watchlist.entries) result[e.status]++
    return result
  }, [watchlist.entries])

  const genres = useMemo(() => [...new Set(watchlist.entries.flatMap((e) => e.snapshot.genres))].sort(), [watchlist.entries])

  return { ...watchlist, query, setQuery, visible, counts, genres, statsOf, infoOf, airing }
}
