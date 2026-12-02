import { useCallback } from 'react'
import { listActivity } from '@/services/firebase/activityRepository'
import { useAuth } from './useAuth'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'
import { useWatchlist } from './useWatchlist'

/** The 20 most recent activity records; refreshed whenever the list changes. */
export function useActivity() {
  const { user } = useAuth()
  const { entries } = useWatchlist()
  const version = entries.reduce((max, e) => Math.max(max, e.updatedAt.getTime()), 0)
  const uid = user?.uid ?? null
  const fetcher = useCallback(async () => ({ data: await listActivity(uid!, 20), stale: false, savedAt: Date.now() }), [uid])
  const state = useQuery(uid ? `Activity:${uid}:${version}:${entries.length}` : null, fetcher, { keepPrevious: true })
  useRefetchOnReconnect(state.refetch)
  return state
}
