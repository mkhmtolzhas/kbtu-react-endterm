import { useEffect, useState } from 'react'

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
  totalSeconds: number
  done: boolean
}

export function splitSeconds(total: number): Countdown {
  const clamped = Math.max(0, Math.floor(total))
  return {
    days: Math.floor(clamped / 86_400),
    hours: Math.floor((clamped % 86_400) / 3600),
    minutes: Math.floor((clamped % 3600) / 60),
    seconds: clamped % 60,
    totalSeconds: clamped,
    done: clamped === 0,
  }
}

/** Seconds remaining until `targetEpochSec`, updated every second. */
export function useCountdown(targetEpochSec: number | null): Countdown {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (targetEpochSec === null) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [targetEpochSec])
  if (targetEpochSec === null) return splitSeconds(0)
  return splitSeconds(targetEpochSec - now / 1000)
}
