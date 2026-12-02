import { useId, useState } from 'react'
import { cx } from '@/components/ui/cx'
import { episodeInfoFromAnime } from '@/features/watchlist/transitions'
import { useWatchlist } from '@/hooks/useWatchlist'
import { WATCH_STATUSES, WATCH_STATUS_LABELS, type AnimeSummary, type WatchStatus } from '@/types'

export function AddToListButton({ anime, compact = false }: { anime: AnimeSummary; compact?: boolean }) {
  const { byId, add, setStatus, status } = useWatchlist()
  const entry = byId.get(anime.id)
  const [busy, setBusy] = useState(false)
  const id = useId()

  const change = async (value: string) => {
    if (!value) return
    setBusy(true)
    if (entry) await setStatus(anime.id, value as WatchStatus, episodeInfoFromAnime(anime))
    else await add(anime, value as WatchStatus)
    setBusy(false)
  }

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="sr-only">
        List status for {anime.title.display}
      </label>
      <select
        id={id}
        value={entry?.status ?? ''}
        disabled={busy || status === 'loading'}
        onChange={(e) => void change(e.target.value)}
        className={cx(
          'rounded-lg border font-medium',
          compact ? 'h-8 px-2 text-xs' : 'h-10 px-3 text-sm',
          entry ? 'border-border bg-bg text-text' : 'border-primary bg-primary text-on-primary',
        )}
      >
        {!entry && <option value="">+ Add to list</option>}
        {WATCH_STATUSES.map((s) => (
          <option key={s} value={s}>
            {entry ? WATCH_STATUS_LABELS[s] : `Add as ${WATCH_STATUS_LABELS[s].toLowerCase()}`}
          </option>
        ))}
      </select>
    </div>
  )
}
