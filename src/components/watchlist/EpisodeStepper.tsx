import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { maxWatchable, type EpisodeInfo } from '@/features/watchlist/transitions'
import { useWatchlist } from '@/hooks/useWatchlist'
import type { WatchlistEntry } from '@/types'

export function EpisodeStepper({ entry, info, size = 'sm' }: { entry: WatchlistEntry; info: EpisodeInfo; size?: 'sm' | 'md' }) {
  const { logEpisode } = useWatchlist()
  const [busy, setBusy] = useState(false)
  const max = maxWatchable(info)
  const atMax = entry.watched >= max
  return (
    <Button
      variant="secondary"
      size={size}
      loading={busy}
      disabled={atMax}
      title={atMax ? 'You’re up to date with aired episodes' : `Mark episode ${entry.watched + 1} as watched`}
      aria-label={`Mark episode ${entry.watched + 1} of ${entry.snapshot.title} as watched`}
      onClick={async () => {
        setBusy(true)
        await logEpisode(entry.animeId, info)
        setBusy(false)
      }}
    >
      +1 episode
    </Button>
  )
}
