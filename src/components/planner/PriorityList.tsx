import { Button } from '@/components/ui/Button'

interface Props {
  items: { animeId: number; title: string; behind: number }[]
  onMove: (animeId: number, direction: -1 | 1) => void
}

export function PriorityList({ items, onMove }: Props) {
  if (items.length < 2) return null
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4" aria-labelledby="priority-heading">
      <div>
        <h2 id="priority-heading" className="text-lg">
          Priority
        </h2>
        <p className="text-xs text-muted">Each watch day is filled from the top of this list.</p>
      </div>
      <ol className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={item.animeId} className="flex items-center gap-2 rounded-lg bg-bg px-2 py-1.5">
            <span className="w-5 text-center text-xs font-semibold text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
            <span className="text-xs text-muted">{item.behind} behind</span>
            <Button variant="ghost" size="sm" disabled={i === 0} onClick={() => onMove(item.animeId, -1)} aria-label={`Move ${item.title} up`}>
              ↑
            </Button>
            <Button variant="ghost" size="sm" disabled={i === items.length - 1} onClick={() => onMove(item.animeId, 1)} aria-label={`Move ${item.title} down`}>
              ↓
            </Button>
          </li>
        ))}
      </ol>
    </section>
  )
}
