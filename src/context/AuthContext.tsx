import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authErrorMessage, authService, isAuthCancelled, type AuthUser } from '@/services/firebase/authService'
import { useToast } from '@/hooks/useToast'

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut'

export interface AuthApi {
  status: AuthStatus
  user: AuthUser | null
  configured: boolean
  pending: boolean
  error: string | null
  clearError: () => void
  signUp: (email: string, password: string, displayName: string) => Promise<boolean>
  logIn: (email: string, password: string) => Promise<boolean>
  logInWithGoogle: () => Promise<boolean>
  logOut: () => Promise<void>
  setDisplayName: (name: string) => void
}

export const AuthContext = createContext<AuthApi | null>(null)

/** Reactive auth state for the whole app; a sign-out that the user did not request is reported as an ended session. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [configured] = useState(() => authService.isConfigured())
  const [status, setStatus] = useState<AuthStatus>(configured ? 'loading' : 'signedOut')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const userRef = useRef<AuthUser | null>(null)
  const loggingOut = useRef(false)

  useEffect(() => {
    if (!configured) return
    return authService.onAuthChange((next) => {
      if (userRef.current && !next && !loggingOut.current) toast.error('Your session has ended — please sign in again.')
      loggingOut.current = false
      userRef.current = next
      setUser((current) => (next && current?.uid === next.uid && current.displayName && !next.displayName ? current : next))
      setStatus(next ? 'signedIn' : 'signedOut')
    })
  }, [configured, toast])

  const run = useCallback(async (action: () => Promise<AuthUser>) => {
    setPending(true)
    setError(null)
    try {
      const next = await action()
      userRef.current = next
      setUser(next)
      setStatus('signedIn')
      return true
    } catch (e) {
      if (!isAuthCancelled(e)) setError(authErrorMessage(e))
      return false
    } finally {
      setPending(false)
    }
  }, [])

  const signUp = useCallback((email: string, password: string, displayName: string) => run(() => authService.signUp(email, password, displayName)), [run])
  const logIn = useCallback((email: string, password: string) => run(() => authService.logIn(email, password)), [run])
  const logInWithGoogle = useCallback(() => run(() => authService.logInWithGoogle()), [run])

  const logOut = useCallback(async () => {
    loggingOut.current = true
    setPending(true)
    try {
      await authService.logOut()
      toast.info('You are logged out.')
    } catch (e) {
      loggingOut.current = false
      toast.error(authErrorMessage(e))
    } finally {
      setPending(false)
    }
  }, [toast])

  const clearError = useCallback(() => setError(null), [])
  const setDisplayName = useCallback((displayName: string) => setUser((current) => (current ? { ...current, displayName } : current)), [])

  const value = useMemo<AuthApi>(
    () => ({ status, user, configured, pending, error, clearError, signUp, logIn, logInWithGoogle, logOut, setDisplayName }),
    [status, user, configured, pending, error, clearError, signUp, logIn, logInWithGoogle, logOut, setDisplayName],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
