import { useCallback, useEffect, useMemo, useState } from 'react'
import { releasedSince, upcomingReleases, nextReminder } from '@/features/reminders/reminders'
import { airingService } from '@/services/anilist/airingService'
import { notifications } from '@/services/notifications'
import { reminderStorage } from '@/services/storage/reminderStorage'
import { useAiringInfo } from './useAiringInfo'
import { useAuth } from './useAuth'
import { useQuery } from './useQuery'
import { useToast } from './useToast'
import { useWatchlist } from './useWatchlist'

const MAX_TIMEOUT_MS = 2_147_000_000

function useReminderData() {
  const { user } = useAuth()
  const { mode, entries } = useWatchlist()
  const uid = mode === 'account' ? (user?.uid ?? null) : null
  const reminded = useMemo(() => (uid ? entries.filter((e) => e.reminder) : []), [uid, entries])
  const ids = useMemo(() => reminded.map((e) => e.animeId), [reminded])
  const airing = useAiringInfo(ids)
  const [sessionStart] = useState(() => Math.floor(Date.now() / 1000))
  const baseline = uid ? reminderStorage.sessionBaseline(uid) : null
  const releasedKey = uid && baseline !== null && ids.length ? `Released:${ids.join(',')}:${baseline}` : null
  const fetcher = useCallback((signal: AbortSignal) => airingService.getReleasedBetween(ids, baseline ?? sessionStart, sessionStart, signal), [ids, baseline, sessionStart])
  const releasedQuery = useQuery(releasedKey, fetcher)
  return { uid, reminded, airing, sessionStart, baseline, releasedSlots: releasedQuery.data ?? [] }
}

/** Upcoming releases of reminded titles plus those that came out since the last visit. */
export function useReleaseReminders() {
  const { uid, reminded, airing, sessionStart, baseline, releasedSlots } = useReminderData()
  const { setReminder } = useWatchlist()
  const [permission, setPermission] = useState(() => notifications.permission())
  const [now, setNow] = useState(sessionStart)

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 60_000)
    return () => clearInterval(timer)
  }, [])

  const upcoming = useMemo(() => upcomingReleases(reminded, airing.data, now), [reminded, airing.data, now])
  const released = useMemo(() => (baseline === null ? [] : releasedSince(reminded, releasedSlots, baseline, sessionStart)), [reminded, releasedSlots, baseline, sessionStart])

  const toggle = useCallback(
    async (animeId: number, on: boolean) => {
      if (on && notifications.permission() === 'default') setPermission(await notifications.request())
      return setReminder(animeId, on)
    },
    [setReminder],
  )

  const requestPermission = useCallback(async () => setPermission(await notifications.request()), [])

  return { enabled: uid !== null, upcoming, released, permission, requestPermission, toggle, loading: airing.status === 'loading' && !airing.data }
}

/** Runs while the app is open: one timer to the nearest reminded release, then a notification (or toast). */
export function useReminderRunner() {
  const { uid, reminded, airing, sessionStart, releasedSlots, baseline } = useReminderData()
  const toast = useToast()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!uid) return
    reminderStorage.write(uid, sessionStart)
  }, [uid, sessionStart])

  useEffect(() => {
    if (baseline === null) return
    const missed = releasedSince(reminded, releasedSlots, baseline, sessionStart)
    if (missed.length) toast.info(`${missed.length} episode${missed.length === 1 ? '' : 's'} you follow came out since your last visit.`)
  }, [releasedSlots, baseline, reminded, sessionStart, toast])

  const refetch = airing.refetch
  useEffect(() => {
    if (!uid) return
    const next = nextReminder(reminded, airing.data, Math.floor(Date.now() / 1000))
    if (!next) return
    const delay = Math.min(MAX_TIMEOUT_MS, Math.max(0, next.airingAt * 1000 - Date.now()))
    const timer = setTimeout(async () => {
      const body = `Episode ${next.episode} is out now.`
      const shown = await notifications.show(next.title, body, `nextep-${next.animeId}-${next.episode}`)
      if (!shown) toast.info(`${next.title}: ${body}`)
      reminderStorage.write(uid, Math.floor(Date.now() / 1000))
      setTick((n) => n + 1)
      refetch()
    }, delay)
    return () => clearTimeout(timer)
  }, [uid, reminded, airing.data, toast, refetch, tick])
}
