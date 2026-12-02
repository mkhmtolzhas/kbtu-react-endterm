import { useContext } from 'react'
import { ThemeContext } from '@/context/ThemeContext'
import { useMediaQuery } from './useMediaQuery'

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider')
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolved = context.theme === 'system' ? (prefersDark ? 'dark' : 'light') : context.theme
  return { ...context, resolved }
}
