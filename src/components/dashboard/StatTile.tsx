import { Link } from 'react-router'

export function StatTile({ label, value, unit, href }: { label: string; value: number | null; unit?: string; href: string }) {
  return (
    <Link to={href} className="group flex flex-col gap-1 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
      <span className="font-display text-3xl text-text tabular-nums">
        {value === null ? '—' : value.toLocaleString('en-GB')}
        {value !== null && unit && <span className="ml-0.5 text-base text-muted">{unit}</span>}
      </span>
      <span className="text-xs text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">View records →</span>
    </Link>
  )
}
