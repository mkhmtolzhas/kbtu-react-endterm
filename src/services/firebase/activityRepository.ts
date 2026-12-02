import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, type Firestore, type WriteBatch } from 'firebase/firestore'
import type { Activity, ActivityEvent } from '@/types/personal'
import { getFirebase } from './app'
import { toDate } from './converters'

/** Adds activity docs to a batch (data-model.md → Activity.type, Activity.animeId, Activity.title, Activity.details, Activity.at). */
export function addActivity(batch: WriteBatch, db: Firestore, uid: string, events: ActivityEvent[]): void {
  for (const event of events) {
    batch.set(doc(collection(db, 'users', uid, 'activity')), {
      type: event.type,
      animeId: event.animeId ?? null,
      title: event.title ? event.title.slice(0, 300) : null,
      details: event.details ?? {},
      at: serverTimestamp(),
    })
  }
}

export async function listActivity(uid: string, count = 20): Promise<Activity[]> {
  const { db } = getFirebase()
  const snap = await getDocs(query(collection(db, 'users', uid, 'activity'), orderBy('at', 'desc'), limit(count)))
  return snap.docs.map((d) => {
    const data = d.data({ serverTimestamps: 'estimate' })
    return { id: d.id, type: data.type, animeId: data.animeId ?? null, title: data.title ?? null, details: data.details ?? {}, at: toDate(data.at) }
  })
}
