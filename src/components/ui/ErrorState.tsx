import { useEffect } from 'react'
import { useCountdown } from '@/hooks/useCountdown'
import { OfflineError, RateLimitedError } from '@/types'
import { Navigate, useLocation } from 'react-router'
import { OfflineNotice } from '@/components/layout/OfflineNotice'
import { Button } from './Button'
import { cx } from './cx'

interface ErrorStateProps {
  error: Error
  onRetry?: () => void
  title?: string
  className?: string
  /** Show a compact notice instead of redirecting to the offline page. */
  inline?: boolean
}

function RateLimitNotice({ error, onRetry }: { error: RateLimitedError; onRetry?: () => void }) {
  const left = useCountdown(error.retryAt / 1000)
  useEffect(() => {
    if (left.done) onRetry?.()
  }, [left.done, onRetry])
  return <p className="text-sm text-muted">The anime database limits requests. Retrying in {left.totalSeconds}s…</p>
}

export function ErrorState({ error, onRetry, title, className, inline = false }: ErrorStateProps) {
  const location = useLocation()
  if (error instanceof OfflineError) {
    if (inline) return <OfflineNotice compact onRetry={onRetry} />
    return <Navigate to={`/offline?from=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return (
    <div role="alert" className={cx('flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-8 text-center', className)}>
      <h2 className="text-xl">{title ?? 'Something went wrong'}</h2>
      {error instanceof RateLimitedError ? <RateLimitNotice error={error} onRetry={onRetry} /> : <p className="max-w-md text-sm text-muted">{error.message}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
