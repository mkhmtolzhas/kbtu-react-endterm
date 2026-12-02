import { readStorage, writeStorage } from './safeStorage'

export type ThemePreference = 'light' | 'dark' | 'system'

const KEY = 'nextep:theme'

export const themeStorage = {
  read(): ThemePreference {
    const value = readStorage('local', KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  },
  write(theme: ThemePreference) {
    writeStorage('local', KEY, theme === 'system' ? null : theme)
  },
}
