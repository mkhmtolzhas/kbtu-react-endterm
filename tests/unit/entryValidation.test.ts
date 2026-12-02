import { describe, expect, it } from 'vitest'
import { validateEntryForm } from '@/features/watchlist/validation'

const base = { status: 'watching', watched: '3', score: '', notes: '' }

describe('validateEntryForm', () => {
  it('parses valid input', () => {
    expect(validateEntryForm({ ...base, score: '8' }, 12)).toEqual({ ok: true, value: { status: 'watching', watched: 3, score: 8, notes: '' } })
  })

  it('rejects progress above episodes available', () => {
    const result = validateEntryForm({ ...base, watched: '13' }, 12)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.watched).toBe('Can’t exceed 12 (episodes available)')
  })

  it('rejects negative or fractional progress', () => {
    expect(validateEntryForm({ ...base, watched: '-1' }, 12).ok).toBe(false)
    expect(validateEntryForm({ ...base, watched: '1.5' }, 12).ok).toBe(false)
  })

  it('accepts an empty score and rejects out-of-range scores', () => {
    expect(validateEntryForm(base, 12).ok).toBe(true)
    const result = validateEntryForm({ ...base, score: '11' }, 12)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.score).toBe('Score must be between 1 and 10')
  })

  it('limits notes to 1000 characters', () => {
    expect(validateEntryForm({ ...base, notes: 'x'.repeat(1001) }, 12).ok).toBe(false)
    expect(validateEntryForm({ ...base, notes: 'x'.repeat(1000) }, 12).ok).toBe(true)
  })

  it('rejects unknown statuses', () => {
    expect(validateEntryForm({ ...base, status: 'binge' }, 12).ok).toBe(false)
  })
})
