import type { Countdown } from '@/hooks/useCountdown'

export function formatCountdown(c: Countdown): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  if (c.days > 0) return `${c.days}d ${c.hours}h ${pad(c.minutes)}m`
  if (c.hours > 0) return `${c.hours}h ${pad(c.minutes)}m`
  return `${c.minutes}m ${pad(c.seconds)}s`
}
