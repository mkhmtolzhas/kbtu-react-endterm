import { useCallback, useEffect, useMemo, useState } from 'react'
import { buildPlan, defaultPriority, toPlannerShows } from '@/features/planner/planner'
import { toLocalDateKey } from '@/features/time/localDate'
import { catchUpStats } from '@/features/watchlist/catchUp'
import { episodeInfoFromEntry } from '@/features/watchlist/transitions'
import { getPlan, savePlan } from '@/services/firebase/planRepository'
import type { CatchUpSettings, PlanResult } from '@/types'
import { useAiringInfo } from './useAiringInfo'
import { useAuth } from './useAuth'
import { useDebounce } from './useDebounce'
import { useQuery } from './useQuery'
import { useRefetchOnReconnect } from './useRefetchOnReconnect'
import { useToast } from './useToast'
import { useWatchlist } from './useWatchlist'

export const DEFAULT_SETTINGS: CatchUpSettings = { dailyMinutes: 60, weekdays: [0, 1, 2, 3, 4, 5, 6], priority: [] }

function sameResult(a: PlanResult | undefined, b: PlanResult) {
  return a !== undefined && JSON.stringify({ ...a, days: a.days.slice(0, 120) }) === JSON.stringify({ ...b, days: b.days.slice(0, 120) })
}

/** Catch-up planner state: settings, live plan from real airing data, saving and marking episodes. */
export function useCatchUpPlan() {
  const { user } = useAuth()
  const uid = user?.uid ?? null
  const toast = useToast()
  const watchlist = useWatchlist()
  const [today] = useState(() => new Date())

  const watching = useMemo(() => watchlist.entries.filter((e) => e.status === 'watching'), [watchlist.entries])
  const watchingIds = useMemo(() => watching.map((e) => e.animeId), [watching])
  const airing = useAiringInfo(watchingIds)

  const savedQuery = useQuery(uid ? `Plan:${uid}` : null, useCallback(async () => ({ data: await getPlan(uid!), stale: false, savedAt: Date.now() }), [uid]))
  useRefetchOnReconnect(savedQuery.refetch)
  const saved = savedQuery.data ?? null
  const [draft, setDraft] = useState<CatchUpSettings | null>(null)
  const settings = draft ?? saved?.settings ?? DEFAULT_SETTINGS

  const shows = useMemo(() => toPlannerShows(watchlist.entries, airing.data), [watchlist.entries, airing.data])
  const priority = useMemo(() => {
    const ids = new Set(shows.map((s) => s.animeId))
    const kept = settings.priority.filter((id) => ids.has(id))
    const missing = defaultPriority(shows.filter((s) => !kept.includes(s.animeId)))
    return [...kept, ...missing]
  }, [settings.priority, shows])

  const savedLoaded = uid === null || savedQuery.data !== undefined || savedQuery.error !== null
  const ready = watchlist.status === 'ready' && (watchingIds.length === 0 || airing.data !== undefined) && savedLoaded
  const result = useMemo(
    () => (ready ? buildPlan({ shows, dailyMinutes: settings.dailyMinutes, weekdays: settings.weekdays, priority, startDate: today }) : null),
    [ready, shows, settings.dailyMinutes, settings.weekdays, priority, today],
  )

  const stats = useMemo(
    () => watching.map((entry) => ({ entry, ...catchUpStats(entry, airing.data?.[entry.animeId]) })).sort((a, b) => priority.indexOf(a.entry.animeId) - priority.indexOf(b.entry.animeId)),
    [watching, airing.data, priority],
  )

  const [saving, setSaving] = useState(false)
  const save = useCallback(async () => {
    if (!uid || !result) return
    setSaving(true)
    try {
      await savePlan(uid, { settings: { ...settings, priority }, result, startDate: toLocalDateKey(today) }, { recordActivity: true })
      setDraft(null)
      savedQuery.refetch()
      toast.success('Plan saved')
    } catch {
      toast.error('Couldn’t save the plan. Please try again.')
    } finally {
      setSaving(false)
    }
  }, [uid, result, settings, priority, today, savedQuery, toast])

  const resultKey = result ? JSON.stringify(result) : null
  const debouncedKey = useDebounce(resultKey, 1000)
  useEffect(() => {
    if (!uid || !saved || draft || !result || debouncedKey !== resultKey || sameResult(saved.result, result)) return
    savePlan(uid, { settings: saved.settings, result, startDate: toLocalDateKey(today) }, { recordActivity: false }).catch(() => {})
  }, [uid, saved, draft, result, resultKey, debouncedKey, today])

  const markWatched = useCallback(
    (animeId: number) => {
      const entry = watchlist.byId.get(animeId)
      if (!entry) return Promise.resolve(false)
      return watchlist.logEpisode(animeId, episodeInfoFromEntry(entry.snapshot, airing.data?.[animeId]))
    },
    [watchlist, airing.data],
  )

  const reorder = useCallback(
    (animeId: number, direction: -1 | 1) => {
      const next = [...priority]
      const i = next.indexOf(animeId)
      const j = i + direction
      if (i < 0 || j < 0 || j >= next.length) return
      ;[next[i], next[j]] = [next[j], next[i]]
      setDraft({ ...settings, priority: next })
    },
    [priority, settings],
  )

  return {
    settings,
    setSettings: (next: Omit<CatchUpSettings, 'priority'>) => setDraft({ ...settings, ...next }),
    priority,
    reorder,
    result,
    stats,
    loading: !ready,
    error: airing.error ?? savedQuery.error,
    retry: () => {
      airing.refetch()
      savedQuery.refetch()
    },
    saved,
    unsaved: draft !== null || (saved === null && result !== null && result.kind !== 'nothingBehind'),
    save,
    saving,
    markWatched,
    byId: watchlist.byId,
    today,
  }
}
