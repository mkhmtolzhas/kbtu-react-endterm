import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import type { AnimeSummary } from '@/types'
import { AnimeCard } from './AnimeCard'

const gridClass = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'

export function AnimeGrid({ items, renderAction, renderBadge }: { items: AnimeSummary[]; renderAction?: (anime: AnimeSummary) => ReactNode; renderBadge?: (anime: AnimeSummary) => ReactNode }) {
  return (
    <ul className={gridClass}>
      {items.map((anime) => (
        <li key={anime.id} className="flex">
          <div className="h-full w-full">
            <AnimeCard anime={anime} action={renderAction?.(anime)} badge={renderBadge?.(anime)} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AnimeGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={gridClass} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}
