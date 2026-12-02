import { Link } from 'react-router'

interface Segment {
  key: string
  label: string
  count: number
  href: string
}

/** Horizontal bars; every bar is a link to the matching records. */
export function Breakdown({ title, segments }: { title: string; segments: Segment[] }) {
  const max = Math.max(1, ...segments.map((s) => s.count))
  const total = segments.reduce((n, s) => n + s.count, 0)
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4" aria-label={title}>
      <h2 className="text-lg">{title}</h2>
      {segments.length === 0 ? (
        <p className="text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {segments.map((s) => (
            <li key={s.key}>
              <Link to={s.href} className="group grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-subtle" aria-label={`${s.label}: ${s.count} of ${total}`}>
                <span className="truncate text-sm">{s.label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-subtle" aria-hidden>
                  <span className="block h-full rounded-full bg-primary transition-[width] group-hover:opacity-80" style={{ width: `${(s.count / max) * 100}%` }} />
                </span>
                <span className="text-right text-sm font-semibold tabular-nums">{s.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
