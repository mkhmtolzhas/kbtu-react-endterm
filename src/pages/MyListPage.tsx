import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { EntryEditor } from '@/components/watchlist/EntryEditor'
import { EntryRow } from '@/components/watchlist/EntryRow'
import { ListFilters } from '@/components/watchlist/ListFilters'
import { ReminderToggle } from '@/components/watchlist/ReminderToggle'
import { UpcomingReleases } from '@/components/watchlist/UpcomingReleases'
import { useFilteredWatchlist } from '@/hooks/useMyList'

export default function MyListPage() {
  useDocumentTitle('My list')
  const list = useFilteredWatchlist()
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)
  const editing = editingId !== null ? list.byId.get(editingId) : undefined
  const toDelete = deletingId !== null ? list.byId.get(deletingId) : undefined

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">My list</h1>
          <p className="text-sm text-muted">{list.mode === 'account' ? 'Synced to your account.' : 'Saved on this device only.'}</p>
        </div>
        {list.mode === 'account' && list.pendingIds.size > 0 && <p className="text-sm text-warning">{list.pendingIds.size} change(s) waiting to sync</p>}
      </header>

      {list.mode === 'guest' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-info/30 bg-info-soft p-4 sm:flex-row sm:items-center sm:justify-between" role="note">
          <p className="text-sm">
            <strong>This list is stored only on this device.</strong> Sign in to keep it, sync it across devices and unlock the catch-up planner.
          </p>
          <div className="flex gap-2">
            <ButtonLink to="/signup" variant="primary" size="sm">
              Sign up
            </ButtonLink>
            <ButtonLink to="/login?next=%2Fmy-list" size="sm">
              Log in
            </ButtonLink>
          </div>
        </div>
      )}

      {list.mode === 'account' && list.entries.some((e) => e.reminder) && <UpcomingReleases />}

      <ListFilters query={list.query} counts={list.counts} genres={list.genres} onChange={list.setQuery} />

      {list.status === 'error' && list.error ? (
        <ErrorState error={list.error} onRetry={() => window.location.reload()} />
      ) : list.status === 'loading' ? (
        <div className="flex flex-col gap-3" aria-busy>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : list.entries.length === 0 ? (
        <EmptyState title="Your list is empty" action={<ButtonLink to="/catalog" variant="primary">Browse the catalog</ButtonLink>}>
          Add titles from the catalog, the seasonal chart or the weekly schedule.
        </EmptyState>
      ) : list.visible.length === 0 ? (
        <EmptyState title="No titles match these filters" action={<Button variant="secondary" onClick={() => list.setQuery({ status: null, genre: null, format: null })}>Clear filters</Button>} />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.visible.map((entry) => {
            const stats = list.statsOf(entry)
            return (
              <EntryRow
                key={entry.animeId}
                entry={entry}
                info={list.infoOf(entry)}
                aired={stats.aired}
                behind={stats.behind}
                pending={list.pendingIds.has(entry.animeId)}
                onEdit={() => setEditingId(entry.animeId)}
                onDelete={() => setDeletingId(entry.animeId)}
                extra={list.mode === 'account' ? <ReminderToggle entry={entry} /> : undefined}
              />
            )
          })}
        </ul>
      )}

      {list.mode === 'account' && list.entries.some((e) => e.status === 'watching') && (
        <p className="text-sm text-muted">
          Behind on something? <Link to="/planner" className="font-medium text-primary underline">Plan how to catch up</Link>.
        </p>
      )}

      {editing && <EntryEditor key={editing.animeId} entry={editing} info={list.infoOf(editing)} onClose={() => setEditingId(null)} />}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove from your list?"
        description={toDelete ? `“${toDelete.snapshot.title}” and its progress, score and notes will be removed.` : undefined}
        confirmLabel="Remove"
        danger
        pending={deleting}
        onCancel={() => setDeletingId(null)}
        onConfirm={async () => {
          if (!toDelete) return
          setDeleting(true)
          await list.remove(toDelete.animeId)
          setDeleting(false)
          setDeletingId(null)
        }}
      />
    </div>
  )
}
