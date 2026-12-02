import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { episodeInfoFromAnime, maxWatchable } from '@/features/watchlist/transitions'
import { useWatchlistEntry } from '@/hooks/useWatchlist'
import type { AnimeSummary } from '@/types'
import { AddToListButton } from './AddToListButton'
import { EntryEditor } from './EntryEditor'
import { EpisodeStepper } from './EpisodeStepper'
import { ReminderToggle } from './ReminderToggle'

/** List controls on the details page: status, +1 episode, edit. */
export function EntrySummary({ anime }: { anime: AnimeSummary }) {
  const entry = useWatchlistEntry(anime.id)
  const [editing, setEditing] = useState(false)
  const info = episodeInfoFromAnime(anime)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <AddToListButton anime={anime} />
      {entry && (
        <>
          <span className="text-sm text-muted tabular-nums">
            {anime.episodes ? `${entry.watched} / ${anime.episodes}` : entry.watched} watched{maxWatchable(info) < 5000 && anime.status !== 'FINISHED' ? ` · ${maxWatchable(info)} aired` : ''}
          </span>
          <EpisodeStepper entry={entry} info={info} size="md" />
          <ReminderToggle entry={entry} />
          <Button variant="ghost" onClick={() => setEditing(true)}>
            Edit entry
          </Button>
          {editing && <EntryEditor entry={entry} info={info} onClose={() => setEditing(false)} />}
        </>
      )}
    </div>
  )
}
