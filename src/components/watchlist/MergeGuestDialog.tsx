import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useGuestMerge } from '@/hooks/useGuestMerge'

export function MergeGuestDialog() {
  const { open, guestCount, newCount, merging, merge, dismiss } = useGuestMerge()
  if (!open) return null
  const duplicates = guestCount - newCount
  return (
    <Dialog
      open
      onClose={dismiss}
      title="Add your device list to your account?"
      description={
        <>
          You saved {guestCount} title{guestCount === 1 ? '' : 's'} on this device before signing in.
          {duplicates > 0 && ` ${duplicates} already ${duplicates === 1 ? 'is' : 'are'} in your account and will keep the account version.`}
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={dismiss} disabled={merging}>
            Not now
          </Button>
          <Button onClick={() => void merge()} loading={merging}>
            {newCount ? `Add ${newCount} title${newCount === 1 ? '' : 's'}` : 'Clear device list'}
          </Button>
        </>
      }
    />
  )
}
