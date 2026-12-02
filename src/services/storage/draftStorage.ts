import { readStorage, writeStorage } from './safeStorage'

const MAX_AGE_MS = 24 * 60 * 60 * 1000

function key(form: string, id: string) {
  return `nextep:draft:${form}:${id}`
}

/** Unsaved form values kept for the browser session (data-model.md → FormDraft). */
export const draftStorage = {
  read<T>(form: string, id: string): T | null {
    const raw = readStorage('session', key(form, id))
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as { values: T; savedAt: number }
      return Date.now() - parsed.savedAt > MAX_AGE_MS ? null : parsed.values
    } catch {
      return null
    }
  },
  write<T>(form: string, id: string, values: T) {
    writeStorage('session', key(form, id), JSON.stringify({ values, savedAt: Date.now() }))
  },
  clear(form: string, id: string) {
    writeStorage('session', key(form, id), null)
  },
}
