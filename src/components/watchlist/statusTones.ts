import type { Tone } from '@/components/ui/Badge'
import type { WatchStatus } from '@/types'

export const WATCH_STATUS_TONES: Record<WatchStatus, Tone> = {
  watching: 'info',
  planning: 'neutral',
  completed: 'success',
  paused: 'warning',
  dropped: 'danger',
}
