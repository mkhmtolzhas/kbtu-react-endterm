/** Storage access that never throws (private mode, quota, disabled storage). */
export function readStorage(area: 'local' | 'session', key: string): string | null {
  try {
    return (area === 'local' ? window.localStorage : window.sessionStorage).getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(area: 'local' | 'session', key: string, value: string | null): void {
  try {
    const storage = area === 'local' ? window.localStorage : window.sessionStorage
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, value)
  } catch {
    // ignore
  }
}
