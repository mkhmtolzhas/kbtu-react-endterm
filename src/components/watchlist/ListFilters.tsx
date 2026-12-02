import { Select } from '@/components/ui/Select'
import { cx } from '@/components/ui/cx'
import type { MyListQuery, MyListSort } from '@/features/watchlist/listFilters'
import { MY_LIST_SORTS, MY_LIST_SORT_LABELS } from '@/features/watchlist/listFilters'
import { ANIME_FORMATS, FORMAT_LABELS, WATCH_STATUSES, WATCH_STATUS_LABELS, type AnimeFormat, type WatchStatus } from '@/types'

interface ListFiltersProps {
  query: MyListQuery
  counts: Record<WatchStatus | 'all', number>
  genres: string[]
  onChange: (patch: Partial<MyListQuery>) => void
}

export function ListFilters({ query, counts, genres, onChange }: ListFiltersProps) {
  const tabs: (WatchStatus | null)[] = [null, ...WATCH_STATUSES]
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Filter by status" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
        {tabs.map((status) => {
          const active = query.status === status
          return (
            <button
              key={status ?? 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ status })}
              className={cx('shrink-0 rounded-full px-3 py-1.5 text-sm font-medium', active ? 'bg-primary text-on-primary' : 'bg-subtle text-muted hover:text-text')}
            >
              {status ? WATCH_STATUS_LABELS[status] : 'All'} <span className="tabular-nums opacity-75">{counts[status ?? 'all']}</span>
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Select label="Genre" placeholder="All genres" options={genres.map((g) => ({ value: g, label: g }))} value={query.genre ?? ''} onChange={(e) => onChange({ genre: e.target.value || null })} />
        <Select
          label="Format"
          placeholder="All formats"
          options={ANIME_FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
          value={query.format ?? ''}
          onChange={(e) => onChange({ format: (e.target.value || null) as AnimeFormat | null })}
        />
        <Select label="Sort by" options={MY_LIST_SORTS.map((s) => ({ value: s, label: MY_LIST_SORT_LABELS[s] }))} value={query.sort} onChange={(e) => onChange({ sort: e.target.value as MyListSort })} />
      </div>
    </div>
  )
}
