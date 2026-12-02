import { useCallback, useEffect, useMemo, useState } from 'react'
import { mergeGuestList } from '@/features/watchlist/mergeGuest'
import { guestWatchlistStorage } from '@/services/storage/guestWatchlistStorage'
import { useWatchlist } from './useWatchlist'

/** Offers to move the device (guest) list into the account after sign-in. */
export function useGuestMerge() {
  const { mode, status, entries, importEntries } = useWatchlist()
  const [guest, setGuest] = useState(() => guestWatchlistStorage.read())
  const [dismissed, setDismissed] = useState(false)
  const [merging, setMerging] = useState(false)

  useEffect(() => guestWatchlistStorage.subscribe(setGuest), [])

  const toImport = useMemo(() => (mode === 'account' ? mergeGuestList(guest, entries.map((e) => e.animeId)) : []), [mode, guest, entries])
  const open = mode === 'account' && status === 'ready' && guest.length > 0 && !dismissed

  const merge = useCallback(async () => {
    setMerging(true)
    const ok = toImport.length ? await importEntries(toImport) : true
    if (ok) guestWatchlistStorage.clear()
    setMerging(false)
  }, [toImport, importEntries])

  return { open, guestCount: guest.length, newCount: toImport.length, merging, merge, dismiss: () => setDismissed(true) }
}
