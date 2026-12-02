import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect } from 'react'
import { useParams } from 'react-router'
import { AnimeDetailsView } from '@/components/anime/AnimeDetailsView'
import { EntrySummary } from '@/components/watchlist/EntrySummary'
import { useWatchlist } from '@/hooks/useWatchlist'
import { ErrorState } from '@/components/ui/ErrorState'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StaleBadge } from '@/components/ui/StaleBadge'
import { useAnimeDetails } from '@/hooks/useAnime'
import { NotFoundError } from '@/types'

function DetailsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-40 w-full sm:h-56" />
      <div className="flex gap-4">
        <Skeleton className="h-60 w-40 shrink-0" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  )
}

export default function AnimeDetailsPage() {
  const { id } = useParams()
  const { data, error, stale, savedAt, refetch } = useAnimeDetails(id)
  useDocumentTitle(data?.title.display ?? (error ? 'Title not found' : 'Loading…'))
  const { refreshSnapshot } = useWatchlist()

  useEffect(() => {
    if (data && !stale) refreshSnapshot(data)
  }, [data, stale, refreshSnapshot])

  if (error instanceof NotFoundError) {
    return <NotFoundState title="Title not found" message="There is no anime with this id. It may have been removed or the link is wrong." />
  }
  if (error) return <ErrorState error={error} onRetry={refetch} />
  if (!data) return <DetailsSkeleton />
  return (
    <div className="flex flex-col gap-3">
      <StaleBadge stale={stale} savedAt={savedAt} />
      <AnimeDetailsView anime={data} actions={<EntrySummary anime={data} />} />
    </div>
  )
}
