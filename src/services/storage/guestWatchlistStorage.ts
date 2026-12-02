import { z } from 'zod'
import { AIRING_STATUSES, ANIME_FORMATS, SEASONS } from '@/services/anilist/types'
import { WATCH_STATUSES, type WatchlistEntry } from '@/types/personal'
import { readStorage, writeStorage } from './safeStorage'

const KEY = 'nextep:guest-watchlist:v1'

const itemSchema = z.object({
  animeId: z.number().int().positive(),
  snapshot: z.object({
    title: z.string().min(1).max(300),
    coverImage: z.string(),
    format: z.enum(ANIME_FORMATS).nullable(),
    genres: z.array(z.string()),
    episodes: z.number().nullable(),
    duration: z.number().nullable(),
    season: z.enum(SEASONS).nullable(),
    seasonYear: z.number().nullable(),
    status: z.enum(AIRING_STATUSES).nullable(),
  }),
  status: z.enum(WATCH_STATUSES),
  watched: z.number().int().min(0).max(5000),
  score: z.number().int().min(1).max(10).nullable(),
  notes: z.string().max(1000),
  reminder: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const listSchema = z.object({ version: z.literal(1), items: z.record(z.string(), z.unknown()) })

type Listener = (entries: WatchlistEntry[]) => void
const listeners = new Set<Listener>()

function toEntry(item: z.infer<typeof itemSchema>): WatchlistEntry {
  return { ...item, createdAt: new Date(item.createdAt), updatedAt: new Date(item.updatedAt) }
}

function read(): WatchlistEntry[] {
  const raw = readStorage('local', KEY)
  if (!raw) return []
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    console.warn('Guest watchlist is corrupt; starting fresh')
    return []
  }
  const list = listSchema.safeParse(json)
  if (!list.success) return []
  const entries: WatchlistEntry[] = []
  for (const value of Object.values(list.data.items)) {
    const item = itemSchema.safeParse(value)
    if (item.success) entries.push(toEntry(item.data))
    else console.warn('Dropping an invalid guest watchlist item')
  }
  return entries
}

function write(entries: WatchlistEntry[]): void {
  const items = Object.fromEntries(entries.map((e) => [String(e.animeId), { ...e, createdAt: e.createdAt.toISOString(), updatedAt: e.updatedAt.toISOString() }]))
  writeStorage('local', KEY, JSON.stringify({ version: 1, items }))
  listeners.forEach((listener) => listener(entries))
}

/** Temporary watchlist for guests, stored only on this device (data-model.md → GuestListItem). */
export const guestWatchlistStorage = {
  read,
  write,
  clear() {
    writeStorage('local', KEY, null)
    listeners.forEach((listener) => listener([]))
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) listener(read())
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  },
}
