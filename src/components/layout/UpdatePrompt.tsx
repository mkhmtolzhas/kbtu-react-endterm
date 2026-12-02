import { Button } from '@/components/ui/Button'
import { useAppUpdate } from '@/hooks/useAppUpdate'

export function UpdatePrompt() {
  const { needRefresh, offlineReady, update, dismiss } = useAppUpdate()
  if (!needRefresh && !offlineReady) return null
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-border bg-bg p-3 shadow-card sm:left-4 sm:right-auto">
      <p className="flex-1 text-sm">{needRefresh ? 'A new version of Nextep is available.' : 'Nextep is ready to work offline.'}</p>
      {needRefresh && (
        <Button size="sm" onClick={update}>
          Reload
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={dismiss}>
        {needRefresh ? 'Later' : 'OK'}
      </Button>
    </div>
  )
}
