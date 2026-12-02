import { useContext, useMemo } from 'react'
import { ToastContext } from '@/context/ToastContext'

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  const { show } = context
  return useMemo(
    () => ({
      success: (message: string) => show('success', message),
      error: (message: string) => show('error', message),
      info: (message: string) => show('info', message),
    }),
    [show],
  )
}

export function useToastList() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToastList must be used inside ToastProvider')
  return { toasts: context.toasts, dismiss: context.dismiss }
}
