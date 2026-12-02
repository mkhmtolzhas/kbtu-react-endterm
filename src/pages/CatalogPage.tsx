import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useCallback, useEffect } from 'react'
import { AnimeGrid, AnimeGridSkeleton } from '@/components/anime/AnimeGrid'
import { CatalogFilters } from '@/components/anime/CatalogFilters'
import { AddToListButton } from '@/components/watchlist/AddToListButton'
import { SortSelect } from '@/components/anime/SortSelect'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pagination } from '@/components/ui/Pagination'
import { StaleBadge } from '@/components/ui/StaleBadge'
import { useAnimeSearch } from '@/hooks/useAnime'
import { useCatalogParams } from '@/hooks/useCatalogParams'
import { useSearchInput } from '@/hooks/useSearchInput'
import { formatNumber } from '@/features/time/localDate'
import { PAGE_SIZES, type PageSize } from '@/types'

export default function CatalogPage() {
  const { query, update, reset } = useCatalogParams()
  const commitSearch = useCallback((search: string) => update({ search }), [update])
  const [searchText, setSearchText] = useSearchInput(query.search, commitSearch)
  const { data, error, status, stale, savedAt, refetch } = useAnimeSearch(query)
  useDocumentTitle(query.search ? `“${query.search}” in catalog` : 'Catalog')

  useEffect(() => {
    if (status === 'success' && data && data.items.length === 0 && query.page > 1 && data.lastPage < query.page) {
      update({ page: Math.max(1, data.lastPage) }, { replace: true })
    }
  }, [status, data, query.page, update])

  const goToPage = (page: number) => {
    update({ page })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Catalog</h1>
          <p className="text-sm text-muted" aria-live="polite">
            {data ? `${data.totalCapped ? '5000+' : formatNumber(data.total)} titles` : status === 'loading' ? 'Searching…' : ' '}
          </p>
        </div>
        <div className="flex items-end gap-3">
          <StaleBadge stale={stale} savedAt={savedAt} />
          <SortSelect value={query.sort} onChange={(sort) => update({ sort })} />
        </div>
      </header>

      <CatalogFilters
        query={query}
        searchText={searchText}
        onSearchText={setSearchText}
        onChange={update}
        onReset={() => {
          setSearchText('')
          reset()
        }}
        currentYear={new Date().getFullYear()}
      />

      <div aria-busy={status === 'loading'} className={status === 'loading' && data ? 'opacity-60 transition-opacity' : undefined}>
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data ? (
          <AnimeGridSkeleton count={query.perPage > 12 ? 12 : query.perPage} />
        ) : data.items.length === 0 ? (
          <EmptyState title="Nothing matched" action={<Button variant="secondary" onClick={reset}>Reset filters</Button>}>
            Try a shorter search or fewer filters.
          </EmptyState>
        ) : (
          <AnimeGrid items={data.items} renderAction={(anime) => <AddToListButton anime={anime} compact />} />
        )}
      </div>

      {data && data.items.length > 0 && (
        <Pagination
          page={query.page}
          hasNextPage={data.hasNextPage}
          lastPage={data.totalCapped ? undefined : data.lastPage}
          perPage={query.perPage}
          perPageOptions={PAGE_SIZES}
          onPage={goToPage}
          onPerPage={(perPage) => update({ perPage: perPage as PageSize })}
        />
      )}
    </div>
  )
}
