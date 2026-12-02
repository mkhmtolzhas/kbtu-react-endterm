import { Badge } from './Badge'

export function StaleBadge({ stale, savedAt }: { stale: boolean; savedAt: number | null }) {
  if (!stale) return null
  const when = savedAt ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(savedAt) : 'earlier'
  return <Badge tone="warning">Offline copy from {when}</Badge>
}
