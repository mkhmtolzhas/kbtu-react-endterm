import { Button } from './Button'

interface PaginationProps {
  page: number
  hasNextPage: boolean
  lastPage?: number
  perPage: number
  perPageOptions: readonly number[]
  onPage: (page: number) => void
  onPerPage: (perPage: number) => void
}

export function Pagination({ page, hasNextPage, lastPage, perPage, perPageOptions, onPage, onPerPage }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Previous
        </Button>
        <span className="text-sm text-muted" aria-current="page">
          Page {page}
          {lastPage ? ` of ${lastPage}` : ''}
        </span>
        <Button variant="secondary" size="sm" disabled={!hasNextPage} onClick={() => onPage(page + 1)}>
          Next →
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        Per page
        <select className="h-8 rounded-lg border border-border bg-bg px-2 text-text" value={perPage} onChange={(e) => onPerPage(Number(e.target.value))}>
          {perPageOptions.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
    </nav>
  )
}
