import { ButtonLink, Button } from '@/components/ui/Button'

export function OfflineNotice({ onRetry, compact = false }: { onRetry?: () => void; compact?: boolean }) {
  return (
    <div role="alert" className={compact ? 'flex flex-col items-start gap-2 rounded-xl border border-border bg-surface p-4' : 'mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center'}>
      {!compact && (
        <svg aria-hidden viewBox="0 0 24 24" className="size-14 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 9.3-2.5M8.5 16.4a5 5 0 0 1 5.3-.9M12 20h.01M3 3l18 18" />
        </svg>
      )}
      <h1 className={compact ? 'font-sans text-base font-semibold' : 'text-3xl'}>You’re offline</h1>
      <p className="text-sm text-muted">This content hasn’t been saved on this device yet. Pages you opened before — your list, catalog pages and titles — still work.</p>
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
        <ButtonLink to="/my-list">My list</ButtonLink>
        <ButtonLink to="/catalog">Catalog</ButtonLink>
      </div>
    </div>
  )
}
