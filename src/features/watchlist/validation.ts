import { z } from 'zod'
import { WATCH_STATUSES, type WatchStatus } from '@/types/personal'

export interface EntryFormValues {
  status: string
  watched: string
  score: string
  notes: string
}

export interface EntryFormResult {
  status: WatchStatus
  watched: number
  score: number | null
  notes: string
}

export type EntryFormValidation = { ok: true; value: EntryFormResult } | { ok: false; errors: Partial<Record<keyof EntryFormValues, string>> }

function entrySchema(max: number) {
  return z.object({
    status: z.enum(WATCH_STATUSES, { message: 'Choose a status' }),
    watched: z
      .string()
      .regex(/^\d+$/, 'Enter a whole number of episodes')
      .transform(Number)
      .refine((n) => n <= max, `Can’t exceed ${max} (episodes available)`),
    score: z
      .string()
      .transform((s) => (s === '' ? null : Number(s)))
      .refine((n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 10), 'Score must be between 1 and 10'),
    notes: z.string().max(1000, 'Notes must be at most 1000 characters'),
  })
}

export function validateEntryForm(values: EntryFormValues, maxWatched: number): EntryFormValidation {
  const parsed = entrySchema(maxWatched).safeParse({ ...values, watched: values.watched.trim(), score: values.score.trim() })
  if (parsed.success) return { ok: true, value: parsed.data }
  const errors: Partial<Record<keyof EntryFormValues, string>> = {}
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as keyof EntryFormValues
    errors[field] ??= issue.message
  }
  return { ok: false, errors }
}
