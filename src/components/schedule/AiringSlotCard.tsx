import { Link } from 'react-router'
import { cx } from '@/components/ui/cx'
import { WatchStatusBadge } from '@/components/watchlist/WatchStatusBadge'
import { formatLocalTime } from '@/features/time/localDate'
import type { AiringSlot, WatchStatus } from '@/types'

export function AiringSlotCard({ slot, listStatus, past }: { slot: AiringSlot; listStatus?: WatchStatus; past?: boolean }) {
  return (
    <Link
      to={`/anime/${slot.anime.id}`}
      className={cx(
        'flex gap-2.5 rounded-lg border p-2 transition-colors hover:border-primary',
        listStatus ? 'border-primary/40 bg-info-soft' : 'border-border bg-bg',
        past && 'opacity-70',
      )}
    >
      {slot.anime.coverImage.large ? (
        <img src={slot.anime.coverImage.large} alt="" loading="lazy" className="h-16 w-11 shrink-0 rounded-md object-cover" />
      ) : (
        <div className="h-16 w-11 shrink-0 rounded-md bg-subtle" />
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs font-semibold text-primary tabular-nums">{formatLocalTime(slot.airingAt)}</span>
        <span className="line-clamp-2 text-sm font-medium leading-snug">{slot.anime.title.display}</span>
        <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
          Ep {slot.episode}
          {slot.anime.episodes ? ` / ${slot.anime.episodes}` : ''}
          {listStatus && <WatchStatusBadge status={listStatus} />}
        </span>
      </div>
    </Link>
  )
}
