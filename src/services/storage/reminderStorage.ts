import { readStorage, writeStorage } from './safeStorage'

const key = (uid: string) => `nextep:reminders:${uid}`
const baselines = new Map<string, number | null>()

/** data-model.md → ReminderBookmark.lastSeenReleaseAt (device-local, Unix seconds). */
export const reminderStorage = {
  read(uid: string): number | null {
    const raw = readStorage('local', key(uid))
    const n = raw === null ? NaN : Number(raw)
    return Number.isFinite(n) && n >= 0 ? n : null
  },
  write(uid: string, seconds: number) {
    writeStorage('local', key(uid), String(Math.floor(seconds)))
  },
  /** Value as it was when this page session started, so every consumer sees the same window. */
  sessionBaseline(uid: string): number | null {
    if (!baselines.has(uid)) baselines.set(uid, reminderStorage.read(uid))
    return baselines.get(uid) ?? null
  },
}
