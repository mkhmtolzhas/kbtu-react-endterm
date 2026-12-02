import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createFirestoreWatchlistRepository } from '@/services/firebase/watchlistRepository'
import { createGuestWatchlistRepository } from '@/services/storage/guestWatchlistRepository'
import { applyProgress, applyStatus, episodeInfoFromAnime, maxWatchable, type EpisodeInfo } from '@/features/watchlist/transitions'
import type { EntryFormResult } from '@/features/watchlist/validation'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import type { ActivityEvent, AnimeSummary, EntrySnapshot, WatchStatus, WatchlistEntry, WatchlistRepository } from '@/types'

export interface WatchlistApi {
  mode: 'guest' | 'account'
  status: 'loading' | 'ready' | 'error'
  error: Error | null
  entries: WatchlistEntry[]
  byId: Map<number, WatchlistEntry>
  pendingIds: Set<number>
  add: (anime: AnimeSummary, status: WatchStatus) => Promise<boolean>
  save: (animeId: number, form: EntryFormResult, info: EpisodeInfo) => Promise<boolean>
  logEpisode: (animeId: number, info: EpisodeInfo) => Promise<boolean>
  setStatus: (animeId: number, status: WatchStatus, info: EpisodeInfo) => Promise<boolean>
  setReminder: (animeId: number, reminder: boolean) => Promise<boolean>
  remove: (animeId: number) => Promise<boolean>
  importEntries: (entries: WatchlistEntry[]) => Promise<boolean>
  refreshSnapshot: (anime: AnimeSummary) => void
}

export const WatchlistContext = createContext<WatchlistApi | null>(null)

export function snapshotOf(anime: AnimeSummary): EntrySnapshot {
  return {
    title: anime.title.display.slice(0, 300),
    coverImage: anime.coverImage.large,
    format: anime.format,
    genres: anime.genres,
    episodes: anime.episodes,
    duration: anime.duration,
    season: anime.season,
    seasonYear: anime.seasonYear,
    status: anime.status,
  }
}

function sameSnapshot(a: EntrySnapshot, b: EntrySnapshot) {
  return JSON.stringify(a) === JSON.stringify(b)
}

const LOCAL_COMMIT_MS = 2500

interface Loaded {
  repo: WatchlistRepository
  entries: WatchlistEntry[]
  pendingIds: Set<number>
  error: Error | null
}

/** Shared watchlist: Firestore for signed-in users, this device for guests — same API either way. */
export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, user } = useAuth()
  const toast = useToast()
  const uid = user?.uid ?? null
  const repo = useMemo<WatchlistRepository | null>(() => {
    if (authStatus === 'loading') return null
    if (authStatus === 'signedIn' && uid) return createFirestoreWatchlistRepository(uid)
    return createGuestWatchlistRepository()
  }, [authStatus, uid])
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!repo) return
    return repo.subscribe(
      (state) => setLoaded({ repo, entries: state.entries, pendingIds: state.pendingIds, error: null }),
      (error) => setLoaded({ repo, entries: [], pendingIds: new Set(), error }),
    )
  }, [repo])

  const current = loaded && loaded.repo === repo ? loaded : null
  const entries = useMemo(() => current?.entries ?? [], [current])
  const byId = useMemo(() => new Map(entries.map((e) => [e.animeId, e])), [entries])

  const run = useCallback(
    async (write: () => Promise<void>, success: string) => {
      const pending = write()
      try {
        const outcome = await Promise.race([pending.then(() => 'saved' as const), new Promise<'queued'>((resolve) => setTimeout(() => resolve('queued'), LOCAL_COMMIT_MS))])
        if (outcome === 'queued') {
          toast.info(`${success} on this device — it will sync when you’re back online.`)
          pending.catch(() => toast.error('A change could not be synced and was undone.'))
        } else {
          toast.success(success)
        }
        return true
      } catch {
        toast.error('Couldn’t save your change. Please try again.')
        return false
      }
    },
    [toast],
  )

  const commit = useCallback(
    (next: WatchlistEntry, events: ActivityEvent[], success: string) => {
      if (!repo) return Promise.resolve(false)
      return run(() => repo.update(next, events), success)
    },
    [repo, run],
  )

  const add = useCallback(
    async (anime: AnimeSummary, status: WatchStatus) => {
      if (!repo) return false
      const existing = byId.get(anime.id)
      if (existing) {
        if (existing.status === status) return true
        const { entry, events } = applyStatus(existing, episodeInfoFromAnime(anime), status)
        return commit(entry, events, 'List updated')
      }
      const now = new Date()
      const watched = status === 'completed' && anime.status === 'FINISHED' && anime.episodes ? anime.episodes : 0
      const entry: WatchlistEntry = { animeId: anime.id, snapshot: snapshotOf(anime), status, watched, score: null, notes: '', reminder: false, createdAt: now, updatedAt: now }
      return run(() => repo.add(entry, [{ type: 'entryAdded', animeId: anime.id, title: entry.snapshot.title, details: { to: status } }]), 'Added to your list')
    },
    [repo, byId, commit, run],
  )

  const save = useCallback(
    async (animeId: number, form: EntryFormResult, info: EpisodeInfo) => {
      const entry = byId.get(animeId)
      if (!entry) return false
      const progressed = applyProgress(entry, info, form.watched)
      const statused = form.status !== entry.status ? applyStatus(progressed.entry, info, form.status) : { entry: progressed.entry, events: [] }
      const next = { ...statused.entry, score: form.score, notes: form.notes }
      return commit(next, [...progressed.events, ...statused.events], 'Entry saved')
    },
    [byId, commit],
  )

  const logEpisode = useCallback(
    async (animeId: number, info: EpisodeInfo) => {
      const entry = byId.get(animeId)
      if (!entry) return false
      if (entry.watched + 1 > maxWatchable(info)) {
        toast.error('No newer episode has aired yet.')
        return false
      }
      const { entry: next, events } = applyProgress(entry, info, entry.watched + 1)
      return commit(next, events, `Episode ${next.watched} logged`)
    },
    [byId, commit, toast],
  )

  const setStatus = useCallback(
    async (animeId: number, status: WatchStatus, info: EpisodeInfo) => {
      const entry = byId.get(animeId)
      if (!entry || entry.status === status) return true
      const { entry: next, events } = applyStatus(entry, info, status)
      return commit(next, events, 'Status updated')
    },
    [byId, commit],
  )

  const setReminder = useCallback(
    async (animeId: number, reminder: boolean) => {
      const entry = byId.get(animeId)
      if (!entry) return false
      return commit({ ...entry, reminder }, [], reminder ? 'Reminder on' : 'Reminder off')
    },
    [byId, commit],
  )

  const remove = useCallback(
    async (animeId: number) => {
      const entry = byId.get(animeId)
      if (!entry || !repo) return false
      return run(() => repo.remove(entry, [{ type: 'entryRemoved', animeId, title: entry.snapshot.title, details: { from: entry.status } }]), 'Removed from your list')
    },
    [byId, repo, run],
  )

  const importEntries = useCallback(
    async (list: WatchlistEntry[]) => {
      if (!repo) return false
      return run(() => repo.importEntries(list), `${list.length} title${list.length === 1 ? '' : 's'} added to your account`)
    },
    [repo, run],
  )

  const refreshSnapshot = useCallback(
    (anime: AnimeSummary) => {
      const entry = byId.get(anime.id)
      if (!entry || !repo) return
      const snapshot = snapshotOf(anime)
      if (sameSnapshot(entry.snapshot, snapshot)) return
      repo.update({ ...entry, snapshot }, []).catch(() => {})
    },
    [byId, repo],
  )

  const value = useMemo<WatchlistApi>(
    () => ({
      mode: authStatus === 'signedIn' ? 'account' : 'guest',
      status: current ? (current.error ? 'error' : 'ready') : 'loading',
      error: current?.error ?? null,
      entries,
      byId,
      pendingIds: current?.pendingIds ?? new Set<number>(),
      add,
      save,
      logEpisode,
      setStatus,
      setReminder,
      remove,
      importEntries,
      refreshSnapshot,
    }),
    [authStatus, current, entries, byId, add, save, logEpisode, setStatus, setReminder, remove, importEntries, refreshSnapshot],
  )
  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>
}
