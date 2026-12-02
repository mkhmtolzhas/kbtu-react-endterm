/** Local-calendar helpers built on native Date. Days advance by calendar date, never by +24h, so DST is safe. */

export const LOCALE = 'en-GB'

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function fromLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addLocalDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

export function startOfLocalWeek(date: Date): Date {
  return addLocalDays(startOfLocalDay(date), -weekdayIndex(date))
}

export function toUnixSeconds(date: Date): number {
  return Math.floor(date.getTime() / 1000)
}

export function fromUnixSeconds(seconds: number): Date {
  return new Date(seconds * 1000)
}

export function formatLocalTime(epochSec: number, locale: string = LOCALE): string {
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(fromUnixSeconds(epochSec))
}

export function formatLocalDate(date: Date, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }, locale: string = LOCALE): string {
  return new Intl.DateTimeFormat(locale, options).format(date)
}

export function formatLocalDateTime(epochSec: number, locale: string = LOCALE): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(fromUnixSeconds(epochSec))
}

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export function formatNumber(n: number): string {
  return n.toLocaleString(LOCALE)
}
