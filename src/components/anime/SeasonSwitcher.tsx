import { NavLink } from 'react-router'
import { cx } from '@/components/ui/cx'
import { seasonPath, shiftSeason, type SeasonRef } from '@/features/schedule/season'
import { SEASON_LABELS } from '@/types'

export function SeasonSwitcher({ current, selected }: { current: SeasonRef; selected: SeasonRef }) {
  const options = [
    { label: 'Previous', ref: shiftSeason(current, -1) },
    { label: 'Current', ref: current },
    { label: 'Next', ref: shiftSeason(current, 1) },
  ]
  return (
    <nav aria-label="Season" className="flex flex-wrap gap-1.5">
      {options.map(({ label, ref }) => {
        const active = ref.season === selected.season && ref.year === selected.year
        return (
          <NavLink
            key={label}
            to={seasonPath(ref)}
            aria-current={active ? 'page' : undefined}
            className={cx('rounded-full px-3 py-1.5 text-sm font-medium', active ? 'bg-primary text-on-primary' : 'bg-subtle text-muted hover:text-text')}
          >
            {SEASON_LABELS[ref.season]} {ref.year} <span className="opacity-70">· {label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
