import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import type { UserProfile } from '@/types/personal'
import { getFirebase } from './app'
import { toDate } from './converters'

/** users/{uid} — data-model.md → UserProfile. */
export async function createProfile(uid: string, email: string, displayName: string): Promise<void> {
  const { db } = getFirebase()
  await setDoc(doc(db, 'users', uid), { email, displayName, createdAt: serverTimestamp() })
}

/** Creates users/{uid} on the first sign-in through a provider; an existing profile is left untouched. */
export async function ensureProfile(uid: string, email: string, displayName: string): Promise<void> {
  const { db } = getFirebase()
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) await setDoc(ref, { email, displayName, createdAt: serverTimestamp() })
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const { db } = getFirebase()
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  const data = snap.data({ serverTimestamps: 'estimate' })
  return { uid, email: String(data.email ?? ''), displayName: String(data.displayName ?? ''), createdAt: toDate(data.createdAt) }
}

export async function updateDisplayName(uid: string, email: string, displayName: string): Promise<void> {
  const { db } = getFirebase()
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (snap.exists()) await updateDoc(ref, { displayName })
  else await setDoc(ref, { email, displayName, createdAt: serverTimestamp() })
}
