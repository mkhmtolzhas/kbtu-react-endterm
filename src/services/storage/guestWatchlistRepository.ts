import type { WatchlistEntry, WatchlistRepository } from '@/types/personal'
import { guestWatchlistStorage } from './guestWatchlistStorage'

/** Device-only repository for guests; activity is not recorded. */
export function createGuestWatchlistRepository(): WatchlistRepository {
  const replace = (next: WatchlistEntry) => guestWatchlistStorage.write([...guestWatchlistStorage.read().filter((e) => e.animeId !== next.animeId), next])
  return {
    subscribe(onData) {
      onData({ entries: guestWatchlistStorage.read(), pendingIds: new Set(), fromCache: false })
      return guestWatchlistStorage.subscribe((entries) => onData({ entries, pendingIds: new Set(), fromCache: false }))
    },
    async add(entry) {
      replace({ ...entry, createdAt: new Date(), updatedAt: new Date() })
    },
    async update(entry) {
      replace({ ...entry, updatedAt: new Date() })
    },
    async remove(entry) {
      guestWatchlistStorage.write(guestWatchlistStorage.read().filter((e) => e.animeId !== entry.animeId))
    },
    async importEntries(entries) {
      guestWatchlistStorage.write([...guestWatchlistStorage.read(), ...entries])
    },
  }
}
