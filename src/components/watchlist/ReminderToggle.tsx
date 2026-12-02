import { useState } from 'react'
import { cx } from '@/components/ui/cx'
import { useReleaseReminders } from '@/hooks/useReleaseReminders'
import type { WatchlistEntry } from '@/types'

export function ReminderToggle({ entry }: { entry: WatchlistEntry }) {
  const { enabled, toggle, permission } = useReleaseReminders()
  const [busy, setBusy] = useState(false)
  if (!enabled) return null
  const airing = entry.snapshot.status === 'RELEASING' || entry.snapshot.status === 'NOT_YET_RELEASED' || entry.snapshot.status === 'HIATUS'
  if (!airing) return null
  const blocked = permission === 'denied' || permission === 'unsupported'
  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-pressed={entry.reminder}
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await toggle(entry.animeId, !entry.reminder)
          setBusy(false)
        }}
        className={cx(
          'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium',
          entry.reminder ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-muted hover:text-text',
        )}
        title={entry.reminder ? 'Turn off release reminders' : 'Remind me when new episodes come out'}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill={entry.reminder ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        {entry.reminder ? 'Reminder on' : 'Remind me'}
      </button>
      {entry.reminder && blocked && <span className="text-xs text-muted">Notifications are off — you’ll see alerts in the app.</span>}
    </span>
  )
}
