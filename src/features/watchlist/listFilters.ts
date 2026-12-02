import { ANIME_FORMATS, type AnimeFormat } from '@/services/anilist/types'
import { WATCH_STATUSES, type WatchStatus, type WatchlistEntry } from '@/types/personal'

export const MY_LIST_SORTS = ['-updated', 'title', '-behind'] as const
export type MyListSort = (typeof MY_LIST_SORTS)[number]

export const MY_LIST_SORT_LABELS: Record<MyListSort, string> = {
  '-updated': 'Recently updated',
  title: 'Title A–Z',
  '-behind': 'Most episodes behind',
}

export interface MyListQuery {
  status: WatchStatus | null
  genre: string | null
  format: AnimeFormat | null
  sort: MyListSort
}

export const DEFAULT_MY_LIST_QUERY: MyListQuery = { status: null, genre: null, format: null, sort: '-updated' }

function oneOf<T extends string>(values: readonly T[], raw: string | null): T | null {
  return raw !== null && (values as readonly string[]).includes(raw) ? (raw as T) : null
}

export function parseMyListParams(params: URLSearchParams): MyListQuery {
  const genre = params.get('genre')?.trim()
  return {
    status: oneOf(WATCH_STATUSES, params.get('status')),
    genre: genre ? genre.slice(0, 40) : null,
    format: oneOf(ANIME_FORMATS, params.get('format')),
    sort: oneOf(MY_LIST_SORTS, params.get('sort')) ?? DEFAULT_MY_LIST_QUERY.sort,
  }
}

export function toMyListParams(q: MyListQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (q.status) params.set('status', q.status)
  if (q.genre) params.set('genre', q.genre)
  if (q.format) params.set('format', q.format)
  if (q.sort !== DEFAULT_MY_LIST_QUERY.sort) params.set('sort', q.sort)
  return params
}

/** Filters the user's own complete list (not a paged API result). */
export function filterEntries(entries: WatchlistEntry[], q: MyListQuery): WatchlistEntry[] {
  return entries.filter(
    (e) => (!q.status || e.status === q.status) && (!q.genre || e.snapshot.genres.includes(q.genre)) && (!q.format || e.snapshot.format === q.format),
  )
}

export function sortEntries(entries: WatchlistEntry[], sort: MyListSort, behindOf: (entry: WatchlistEntry) => number): WatchlistEntry[] {
  const copy = [...entries]
  if (sort === 'title') return copy.sort((a, b) => a.snapshot.title.localeCompare(b.snapshot.title, 'en', { sensitivity: 'base' }))
  if (sort === '-behind') return copy.sort((a, b) => behindOf(b) - behindOf(a) || b.updatedAt.getTime() - a.updatedAt.getTime())
  return copy.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
}
