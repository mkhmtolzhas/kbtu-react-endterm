import type { WatchlistEntry } from '@/types/personal'

/** Guest entries to create in the account: titles already in the account keep the account's entry. */
export function mergeGuestList(guest: WatchlistEntry[], accountIds: Iterable<number>): WatchlistEntry[] {
  const taken = new Set(accountIds)
  const result: WatchlistEntry[] = []
  for (const entry of guest) {
    if (taken.has(entry.animeId)) continue
    taken.add(entry.animeId)
    result.push(entry)
  }
  return result
}
