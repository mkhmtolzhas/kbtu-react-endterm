import { collection, doc, onSnapshot, serverTimestamp, writeBatch, type DocumentData } from 'firebase/firestore'
import type { ActivityEvent, WatchlistEntry, WatchlistRepository } from '@/types/personal'
import { getFirebase } from './app'
import { addActivity } from './activityRepository'
import { toDate } from './converters'

function fromDoc(data: DocumentData): WatchlistEntry {
  return {
    animeId: data.animeId,
    snapshot: data.snapshot,
    status: data.status,
    watched: data.watched,
    score: data.score ?? null,
    notes: data.notes ?? '',
    reminder: Boolean(data.reminder),
    createdAt: toDate(data.createdAt) ?? new Date(),
    updatedAt: toDate(data.updatedAt) ?? new Date(),
  }
}

function editable(entry: WatchlistEntry) {
  return { snapshot: entry.snapshot, status: entry.status, watched: entry.watched, score: entry.score, notes: entry.notes, reminder: entry.reminder }
}

/** users/{uid}/watchlist/{animeId}; every change is written together with its activity in one batch. */
export function createFirestoreWatchlistRepository(uid: string): WatchlistRepository {
  const { db } = getFirebase()
  const entryRef = (animeId: number) => doc(db, 'users', uid, 'watchlist', String(animeId))

  return {
    subscribe(onData, onError) {
      return onSnapshot(
        collection(db, 'users', uid, 'watchlist'),
        { includeMetadataChanges: true },
        (snap) => {
          const pendingIds = new Set<number>()
          const entries = snap.docs.map((d) => {
            if (d.metadata.hasPendingWrites) pendingIds.add(Number(d.id))
            return fromDoc(d.data({ serverTimestamps: 'estimate' }))
          })
          onData({ entries, pendingIds, fromCache: snap.metadata.fromCache })
        },
        (error) => onError(error),
      )
    },

    async add(entry: WatchlistEntry, events: ActivityEvent[]) {
      const batch = writeBatch(db)
      batch.set(entryRef(entry.animeId), { animeId: entry.animeId, ...editable(entry), createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
      addActivity(batch, db, uid, events)
      await batch.commit()
    },

    async update(entry: WatchlistEntry, events: ActivityEvent[]) {
      const batch = writeBatch(db)
      batch.update(entryRef(entry.animeId), { ...editable(entry), updatedAt: serverTimestamp() })
      addActivity(batch, db, uid, events)
      await batch.commit()
    },

    async remove(entry: WatchlistEntry, events: ActivityEvent[]) {
      const batch = writeBatch(db)
      batch.delete(entryRef(entry.animeId))
      addActivity(batch, db, uid, events)
      await batch.commit()
    },

    async importEntries(entries: WatchlistEntry[]) {
      for (let i = 0; i < entries.length; i += 200) {
        const batch = writeBatch(db)
        for (const entry of entries.slice(i, i + 200)) {
          batch.set(entryRef(entry.animeId), { animeId: entry.animeId, ...editable(entry), createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
          addActivity(batch, db, uid, [{ type: 'entryAdded', animeId: entry.animeId, title: entry.snapshot.title, details: { to: entry.status } }])
        }
        await batch.commit()
      }
    },
  }
}
