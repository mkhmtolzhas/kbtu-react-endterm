import { useEffect, useState } from 'react'
import { useDebounce } from './useDebounce'

/**
 * Local text for a search box that commits to the URL only after the user pauses typing.
 * When the URL value changes from outside (back/forward), the text follows it.
 */
export function useSearchInput(committed: string, onCommit: (value: string) => void, delayMs = 400) {
  const [text, setText] = useState(committed)
  const [lastCommitted, setLastCommitted] = useState(committed)
  if (committed !== lastCommitted) {
    setLastCommitted(committed)
    setText(committed)
  }
  const debounced = useDebounce(text, delayMs)

  useEffect(() => {
    if (debounced !== text) return
    if (debounced.trim() === committed) return
    onCommit(debounced.trim())
  }, [debounced, text, committed, onCommit])

  return [text, setText] as const
}
