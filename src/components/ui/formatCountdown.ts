import type { Countdown } from '@/hooks/useCountdown'

export function formatCountdown(c: Countdown): string {
  const parts = c.days > 0 ? [`${c.days}d`, `${c.hours}h`, `${c.minutes}m`] : [`${c.hours}h`, `${String(c.minutes).padStart(2, '0')}m`, `${String(c.seconds).padStart(2, '0')}s`]
  return parts.join(' ')
}
