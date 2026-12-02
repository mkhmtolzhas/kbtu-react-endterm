/** Personal data models (see specs/.../data-model.md → Personal). */
import type { AiringStatus, AnimeFormat, Season } from '@/services/anilist/types'

export const WATCH_STATUSES = ['watching', 'planning', 'completed', 'paused', 'dropped'] as const
export type WatchStatus = (typeof WATCH_STATUSES)[number]

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  watching: 'Watching',
  planning: 'Planning',
  completed: 'Completed',
  paused: 'Paused',
  dropped: 'Dropped',
}

/** Fields copied from the anime so the list, dashboard and offline view work without the API. */
export interface EntrySnapshot {
  title: string
  coverImage: string
  format: AnimeFormat | null
  genres: string[]
  episodes: number | null
  duration: number | null
  season: Season | null
  seasonYear: number | null
  status: AiringStatus | null
}

export interface WatchlistEntry {
  animeId: number
  snapshot: EntrySnapshot
  status: WatchStatus
  watched: number
  /** 1–10 or null */
  score: number | null
  /** ≤ 1000 chars */
  notes: string
  reminder: boolean
  createdAt: Date
  updatedAt: Date
}

export interface GuestList {
  version: 1
  items: Record<string, Omit<WatchlistEntry, 'createdAt' | 'updatedAt'> & { createdAt: string; updatedAt: string }>
}

export interface UserProfile {
  uid: string
  email: string
  /** 1–40 chars */
  displayName: string
  createdAt: Date | null
}

export const ACTIVITY_TYPES = ['episodeLogged', 'statusChanged', 'planSaved', 'entryAdded', 'entryRemoved'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export interface ActivityDetails {
  from?: string
  to?: string
  episode?: number
}

export interface ActivityEvent {
  type: ActivityType
  animeId: number | null
  title: string | null
  details: ActivityDetails
}

export interface Activity extends ActivityEvent {
  id: string
  at: Date | null
}

export interface CatchUpSettings {
  /** 15–600 */
  dailyMinutes: number
  /** 0 = Monday … 6 = Sunday; at least one */
  weekdays: number[]
  /** animeIds in priority order */
  priority: number[]
}

export interface PlanItem {
  animeId: number
  title: string
  episode: number
  minutes: number
  overBudget?: boolean
  estimated?: boolean
}

export interface PlanDay {
  date: string
  items: PlanItem[]
  totalMinutes: number
}

export type PlanKind = 'caughtUp' | 'never' | 'nothingBehind'

export interface PlanResult {
  kind: PlanKind
  caughtUpOn: string | null
  minDailyMinutes: number | null
  days: PlanDay[]
}

export interface SavedPlan {
  settings: CatchUpSettings
  result: PlanResult
  startDate: string
  generatedAt: Date | null
  savedAt: Date | null
}

export interface WatchlistSnapshotState {
  entries: WatchlistEntry[]
  pendingIds: Set<number>
  fromCache: boolean
}

/** Same interface for the Firestore (account) and localStorage (guest) implementations. */
export interface WatchlistRepository {
  subscribe(onData: (state: WatchlistSnapshotState) => void, onError: (error: Error) => void): () => void
  add(entry: WatchlistEntry, events: ActivityEvent[]): Promise<void>
  update(entry: WatchlistEntry, events: ActivityEvent[]): Promise<void>
  remove(entry: WatchlistEntry, events: ActivityEvent[]): Promise<void>
  importEntries(entries: WatchlistEntry[]): Promise<void>
}
