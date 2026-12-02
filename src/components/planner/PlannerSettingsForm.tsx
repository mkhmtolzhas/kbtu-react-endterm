import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { cx } from '@/components/ui/cx'
import { WEEKDAY_LABELS } from '@/features/time/localDate'
import type { CatchUpSettings } from '@/types'

interface Props {
  settings: CatchUpSettings
  onApply: (next: Omit<CatchUpSettings, 'priority'>) => void
}

export function PlannerSettingsForm({ settings, onApply }: Props) {
  const [minutes, setMinutes] = useState(String(settings.dailyMinutes))
  const [weekdays, setWeekdays] = useState<number[]>(settings.weekdays)
  const [errors, setErrors] = useState<{ minutes?: string; weekdays?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(minutes)
    const found: typeof errors = {}
    if (!/^\d+$/.test(minutes.trim()) || n < 15 || n > 600) found.minutes = 'Enter 15–600 minutes'
    if (weekdays.length === 0) found.weekdays = 'Pick at least one day'
    setErrors(found)
    if (Object.keys(found).length) return
    onApply({ dailyMinutes: n, weekdays: [...weekdays].sort() })
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
      <h2 className="text-lg">Your watch time</h2>
      <Field label="Minutes per watch day" type="number" inputMode="numeric" min={15} max={600} step={5} value={minutes} onChange={(e) => setMinutes(e.target.value)} error={errors.minutes} hint="15–600 minutes" />
      <fieldset aria-describedby={errors.weekdays ? 'weekday-error' : undefined}>
        <legend className="mb-2 text-sm font-medium">Days you watch</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAY_LABELS.map((label, i) => {
            const on = weekdays.includes(i)
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setWeekdays((list) => (on ? list.filter((d) => d !== i) : [...list, i]))}
                className={cx('w-12 rounded-lg border py-1.5 text-sm font-medium', on ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-muted')}
              >
                {label}
              </button>
            )
          })}
        </div>
        <p id="weekday-error" role="alert" className="mt-1 text-xs font-medium text-danger empty:hidden">
          {errors.weekdays ?? ''}
        </p>
      </fieldset>
      <Button type="submit" variant="secondary">
        Update plan
      </Button>
    </form>
  )
}
