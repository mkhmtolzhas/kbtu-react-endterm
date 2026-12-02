import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { FirebaseConfigError, getFirebase } from './app'
import { createProfile, ensureProfile } from './profileRepository'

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
  'auth/popup-blocked': 'The browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',
  'auth/account-exists-with-different-credential': 'This email is already registered with a password. Log in with your email and password.',
  'auth/operation-not-allowed': 'Google sign-in is not enabled for this app yet.',
  'auth/unauthorized-domain': 'Google sign-in is not allowed on this domain.',
}

const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])

function errorCode(error: unknown): string {
  return typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : ''
}

/** The user closed or replaced the Google window: not an error worth showing. */
export function isAuthCancelled(error: unknown): boolean {
  return CANCELLED.has(errorCode(error))
}

/** Profile name for an account created through Google: its name, else the email's local part, within the 1–40 limit. */
export function profileNameFrom(displayName: string | null | undefined, email: string | null | undefined): string {
  const name = (displayName ?? '').trim() || (email ?? '').split('@')[0].trim() || 'Nextep user'
  return name.slice(0, 40).trim()
}

/** Firebase errors → short, non-technical messages. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof FirebaseConfigError) return 'Accounts are unavailable: Firebase is not configured for this build.'
  return MESSAGES[errorCode(error)] ?? 'Something went wrong. Please try again.'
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

  /** Google account in a popup; the first sign-in also creates users/{uid}. */
  async logInWithGoogle(): Promise<AuthUser> {
    const { auth } = getFirebase()
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const credential = await signInWithPopup(auth, provider)
    const { uid, email, displayName } = credential.user
    try {
      await ensureProfile(uid, email ?? '', profileNameFrom(displayName, email))
    } catch {
      // the profile page creates it on the first name change; signing in must not fail because of it
    }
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
