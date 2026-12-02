import { useMemo } from 'react'
import { dashboardStats } from '@/features/dashboard/stats'
import { useLiveAiring } from './useMyList'
import { useWatchlist } from './useWatchlist'

export function useDashboardStats() {
  const { entries, status, error } = useWatchlist()
  const airing = useLiveAiring(entries)
  const data = useMemo(() => dashboardStats(entries, airing.data), [entries, airing.data])
  return { ...data, empty: entries.length === 0, loading: status === 'loading', error, airingLoading: airing.status === 'loading' && !airing.data }
}
