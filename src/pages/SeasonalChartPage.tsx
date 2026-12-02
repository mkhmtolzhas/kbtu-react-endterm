import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { AnimeGrid, AnimeGridSkeleton } from '@/components/anime/AnimeGrid'
import { SeasonSwitcher } from '@/components/anime/SeasonSwitcher'
import { AddToListButton } from '@/components/watchlist/AddToListButton'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { StaleBadge } from '@/components/ui/StaleBadge'
import { currentSeason, parseSeasonRoute } from '@/features/schedule/season'
import { useSeason } from '@/hooks/useSeason'
import { SEASON_LABELS } from '@/types'

export default function SeasonalChartPage() {
  const params = useParams()
  const selected = useMemo(() => parseSeasonRoute(params.year, params.season), [params.year, params.season])
  const [current] = useState(() => currentSeason())
  const [pageState, setPageState] = useState({ key: '', page: 1 })
  const routeKey = `${params.year}/${params.season}`
  const page = pageState.key === routeKey ? pageState.page : 1
  const { data, error, refetch, stale, savedAt, status } = useSeason(selected, page)
  useDocumentTitle(selected ? `${SEASON_LABELS[selected.season]} ${selected.year}` : 'Season not found')

  if (!selected) return <NotFoundState title="Season not found" message="Use a link like /seasons/2026/fall." backTo="/seasons" backLabel="Current season" />

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl">
            {SEASON_LABELS[selected.season]} {selected.year}
          </h1>
          <StaleBadge stale={stale} savedAt={savedAt} />
        </div>
        <SeasonSwitcher current={current} selected={selected} />
      </header>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <AnimeGridSkeleton />
      ) : data.items.length === 0 ? (
        <EmptyState title="No titles announced yet">Check back closer to the season start.</EmptyState>
      ) : (
        <div aria-busy={status === 'loading'} className="flex flex-col gap-4">
          <AnimeGrid items={data.items} renderAction={(anime) => <AddToListButton anime={anime} compact />} />
          <nav aria-label="Pagination" className="flex items-center justify-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPageState({ key: routeKey, page: page - 1 })}>
              ← Previous
            </Button>
            <span className="text-sm text-muted">Page {page}</span>
            <Button variant="secondary" size="sm" disabled={!data.hasNextPage} onClick={() => setPageState({ key: routeKey, page: page + 1 })}>
              Next →
            </Button>
          </nav>
        </div>
      )}
    </div>
  )
}
