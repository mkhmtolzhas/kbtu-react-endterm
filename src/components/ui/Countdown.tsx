import { useCountdown, type Countdown as CountdownValue } from '@/hooks/useCountdown'
import { formatCountdown } from './formatCountdown'
import { cx } from './cx'

function spoken(c: CountdownValue) {
  return `${c.days} days ${c.hours} hours ${c.minutes} minutes ${c.seconds} seconds`
}

export function Countdown({ target, prefix, className }: { target: number; prefix?: string; className?: string }) {
  const value = useCountdown(target)
  if (value.done) return <span className={cx('font-medium text-success', className)}>Out now</span>
  return (
    <span role="timer" aria-live="off" aria-label={`${prefix ?? ''} ${spoken(value)}`.trim()} className={cx('tabular-nums', className)}>
      {prefix && <span className="text-muted">{prefix} </span>}
      {formatCountdown(value)}
    </span>
  )
}
