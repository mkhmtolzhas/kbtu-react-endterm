import { useCallback, useState } from 'react'
import { useAuth } from './useAuth'

/** Google sign-in for the auth pages; `busy` tells which button shows the spinner while auth is pending. */
export function useGoogleSignIn() {
  const { logInWithGoogle, pending } = useAuth()
  const [busy, setBusy] = useState(false)

  const signIn = useCallback(async () => {
    setBusy(true)
    try {
      return await logInWithGoogle()
    } finally {
      setBusy(false)
    }
  }, [logInWithGoogle])

  return { signIn, busy, passwordPending: pending && !busy, disabled: pending }
}
