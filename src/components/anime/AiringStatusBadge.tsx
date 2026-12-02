import { Badge, type Tone } from '@/components/ui/Badge'
import { statusLabel } from '@/features/anime/display'
import type { AiringStatus } from '@/types'

const tones: Record<AiringStatus, Tone> = {
  RELEASING: 'info',
  FINISHED: 'neutral',
  NOT_YET_RELEASED: 'warning',
  HIATUS: 'warning',
  CANCELLED: 'danger',
}

export function AiringStatusBadge({ status }: { status: AiringStatus | null }) {
  if (!status) return null
  return <Badge tone={tones[status]}>{statusLabel(status)}</Badge>
}
