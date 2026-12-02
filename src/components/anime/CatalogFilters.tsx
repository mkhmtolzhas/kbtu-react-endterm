import { useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { cx } from '@/components/ui/cx'
import {
  AIRING_STATUSES,
  ANIME_FORMATS,
  COUNTRIES,
  COUNTRY_LABELS,
  FIRST_YEAR,
  FORMAT_LABELS,
  GENRES,
  MIN_SCORES,
  SEASONS,
  SEASON_LABELS,
  STATUS_LABELS,
  countActiveFilters,
  type AiringStatus,
  type AnimeFormat,
  type CatalogQuery,
  type Country,
  type Season,
} from '@/types'

interface CatalogFiltersProps {
  query: CatalogQuery
  searchText: string
  onSearchText: (text: string) => void
  onChange: (patch: Partial<CatalogQuery>) => void
  onReset: () => void
  currentYear: number
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(
        'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
        pressed ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-muted hover:text-text',
      )}
    >
      {children}
    </button>
  )
}

export function CatalogFilters({ query, searchText, onSearchText, onChange, onReset, currentYear }: CatalogFiltersProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const active = countActiveFilters(query)
  const years = Array.from({ length: currentYear + 1 - FIRST_YEAR + 1 }, (_, i) => String(currentYear + 1 - i))

  return (
    <section aria-label="Search and filters" className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field
          label="Search titles"
          type="search"
          placeholder="e.g. Frieren"
          value={searchText}
          onChange={(e) => onSearchText(e.target.value)}
          maxLength={100}
          className="flex-1"
          autoComplete="off"
        />
        <div className="flex gap-2">
          <Button variant="secondary" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)} className="md:hidden">
            Filters{active ? ` (${active})` : ''}
          </Button>
          <Button variant="ghost" onClick={onReset} disabled={!active && !query.search}>
            Reset filters
          </Button>
        </div>
      </div>

      <div id={panelId} className={cx('flex-col gap-4', open ? 'flex' : 'hidden md:flex')}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Format</legend>
          <div className="flex flex-wrap gap-1.5">
            {ANIME_FORMATS.map((f) => (
              <Chip key={f} pressed={query.formats.includes(f)} onClick={() => onChange({ formats: toggle<AnimeFormat>(query.formats, f) })}>
                {FORMAT_LABELS[f]}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Genres</legend>
          <div className="flex flex-wrap gap-1.5">
            {GENRES.map((g) => (
              <Chip key={g} pressed={query.genres.includes(g)} onClick={() => onChange({ genres: toggle<string>(query.genres, g) })}>
                {g}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Select
            label="Airing status"
            placeholder="Any"
            options={AIRING_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
            value={query.status ?? ''}
            onChange={(e) => onChange({ status: (e.target.value || null) as AiringStatus | null })}
          />
          <Select
            label="Season"
            placeholder="Any"
            options={SEASONS.map((s) => ({ value: s, label: SEASON_LABELS[s] }))}
            value={query.season ?? ''}
            onChange={(e) => onChange({ season: (e.target.value || null) as Season | null })}
          />
          <Select
            label="Year"
            placeholder="Any"
            options={years.map((y) => ({ value: y, label: y }))}
            value={query.year === null ? '' : String(query.year)}
            onChange={(e) => onChange({ year: e.target.value ? Number(e.target.value) : null })}
          />
          <Select
            label="Minimum score"
            placeholder="Any"
            options={MIN_SCORES.filter((s) => s > 0).map((s) => ({ value: String(s), label: `${s}%+` }))}
            value={query.minScore === null ? '' : String(query.minScore)}
            onChange={(e) => onChange({ minScore: e.target.value ? Number(e.target.value) : null })}
          />
          <Select
            label="Country"
            placeholder="Any"
            options={COUNTRIES.map((c) => ({ value: c, label: COUNTRY_LABELS[c] }))}
            value={query.country ?? ''}
            onChange={(e) => onChange({ country: (e.target.value || null) as Country | null })}
          />
        </div>
      </div>
    </section>
  )
}
