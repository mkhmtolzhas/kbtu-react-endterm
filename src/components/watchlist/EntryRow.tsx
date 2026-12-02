import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatLabel } from '@/features/anime/display'
import type { EpisodeInfo } from '@/features/watchlist/transitions'
import type { WatchlistEntry } from '@/types'
import { EpisodeStepper } from './EpisodeStepper'
import { WatchStatusBadge } from './WatchStatusBadge'

interface EntryRowProps {
  entry: WatchlistEntry
  info: EpisodeInfo
  aired: number | null
  behind: number
  pending: boolean
  onEdit: () => void
  onDelete: () => void
  extra?: ReactNode
}

export function EntryRow({ entry, info, aired, behind, pending, onEdit, onDelete, extra }: EntryRowProps) {
  const total = entry.snapshot.episodes
  const progressMax = total ?? aired ?? Math.max(entry.watched, 1)
  const percent = Math.min(100, Math.round((entry.watched / Math.max(progressMax, 1)) * 100))
  return (
    <li className="flex gap-3 rounded-xl border border-border bg-surface p-3">
      <Link to={`/anime/${entry.animeId}`} className="shrink-0">
        {entry.snapshot.coverImage ? <img src={entry.snapshot.coverImage} alt="" loading="lazy" className="h-24 w-16 rounded-lg object-cover" /> : <div className="h-24 w-16 rounded-lg bg-subtle" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/anime/${entry.animeId}`} className="truncate font-semibold hover:text-primary">
            {entry.snapshot.title}
          </Link>
          <WatchStatusBadge status={entry.status} />
          {pending && <Badge tone="warning">Pending sync</Badge>}
          {behind > 0 && entry.status === 'watching' && <Badge tone="info">{behind} behind</Badge>}
        </div>
        <p className="text-xs text-muted">
          {formatLabel(entry.snapshot)} · {total ? `${entry.watched} / ${total}` : entry.watched} watched{aired !== null && info.status !== 'FINISHED' ? ` · ${aired} aired` : ''}
          {entry.score !== null ? ` · ★ ${entry.score}/10` : ''}
        </p>
        <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label="Progress" aria-valuenow={entry.watched} aria-valuemin={0} aria-valuemax={progressMax}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        {entry.notes && <p className="line-clamp-1 text-xs text-muted">“{entry.notes}”</p>}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <EpisodeStepper entry={entry} info={info} />
          <Button variant="ghost" size="sm" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete} className="text-danger">
            Delete
          </Button>
          {extra}
        </div>
      </div>
    </li>
  )
}
