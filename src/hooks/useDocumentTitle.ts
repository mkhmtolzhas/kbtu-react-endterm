import { useEffect } from 'react'

export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · Nextep` : 'Nextep — Anime Airing Tracker'
  }, [title])
}
