import { Badge } from '@/components/ui/Badge'
import { WATCH_STATUS_LABELS, type WatchStatus } from '@/types'
import { WATCH_STATUS_TONES } from './statusTones'

export function WatchStatusBadge({ status }: { status: WatchStatus }) {
  return <Badge tone={WATCH_STATUS_TONES[status]}>{WATCH_STATUS_LABELS[status]}</Badge>
}
