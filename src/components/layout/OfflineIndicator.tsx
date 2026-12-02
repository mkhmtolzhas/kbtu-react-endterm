import { useEffect, useRef, useState } from 'react'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { cx } from '@/components/ui/cx'

/** Always-present live region: shows "offline", then "back online" for a moment after reconnecting. */
export function OfflineIndicator() {
  const online = useOnlineStatus()
  const [justReconnected, setJustReconnected] = useState(false)
  const wasOnline = useRef(online)

  useEffect(() => {
    if (online && !wasOnline.current) {
      const show = setTimeout(() => setJustReconnected(true), 0)
      const hide = setTimeout(() => setJustReconnected(false), 3000)
      wasOnline.current = online
      return () => {
        clearTimeout(show)
        clearTimeout(hide)
      }
    }
    wasOnline.current = online
  }, [online])

  const visible = !online || justReconnected
  return (
    <div role="status" aria-live="polite" className={cx('flex justify-center', visible ? 'pointer-events-none fixed inset-x-0 top-[calc(4.25rem+env(safe-area-inset-top))] z-40' : 'sr-only')}>
      {!online ? (
        <span className="pointer-events-auto flex items-center gap-2 rounded-full bg-warning-soft px-4 py-1.5 text-sm font-medium text-warning shadow-card">
          <span aria-hidden className="size-2 rounded-full bg-warning" />
          You’re offline — showing saved content
        </span>
      ) : justReconnected ? (
        <span className="flex items-center gap-2 rounded-full bg-success-soft px-4 py-1.5 text-sm font-medium text-success shadow-card">
          <span aria-hidden className="size-2 rounded-full bg-success" />
          Back online — refreshing
        </span>
      ) : (
        'Online'
      )}
    </div>
  )
}
