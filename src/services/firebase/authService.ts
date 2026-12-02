import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { FirebaseConfigError, getFirebase } from './app'
import { createProfile } from './profileRepository'

export interface AuthUser {
  uid: string
  email: string
  displayName: string
  createdAt: Date | null
}

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'This password is too weak.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
}

/** Firebase errors → short, non-technical messages. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof FirebaseConfigError) return 'Accounts are unavailable: Firebase is not configured for this build.'
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : ''
  return MESSAGES[code] ?? 'Something went wrong. Please try again.'
}

export function toAuthUser(user: User): AuthUser {
  const created = user.metadata.creationTime ? new Date(user.metadata.creationTime) : null
  return { uid: user.uid, email: user.email ?? '', displayName: user.displayName || (user.email ?? '').split('@')[0], createdAt: created }
}

export const authService = {
  isConfigured(): boolean {
    try {
      getFirebase()
      return true
    } catch {
      return false
    }
  },

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    const { auth } = getFirebase()
    return onAuthStateChanged(auth, (user) => callback(user ? toAuthUser(user) : null))
  },

  async signUp(email: string, password: string, displayName: string): Promise<AuthUser> {
    const { auth } = getFirebase()
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
    await updateProfile(credential.user, { displayName: displayName.trim() })
    await createProfile(credential.user.uid, credential.user.email ?? email.trim(), displayName.trim())
    return toAuthUser(credential.user)
  },

  async logIn(email: string, password: string): Promise<AuthUser> {
    const { auth } = getFirebase()
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
    return toAuthUser(credential.user)
  },

  async logOut(): Promise<void> {
    await signOut(getFirebase().auth)
  },

  async updateDisplayName(displayName: string): Promise<void> {
    const user = getFirebase().auth.currentUser
    if (user) await updateProfile(user, { displayName: displayName.trim() })
  },

  currentUser(): AuthUser | null {
    const user = getFirebase().auth.currentUser
    return user ? toAuthUser(user) : null
  },
}
