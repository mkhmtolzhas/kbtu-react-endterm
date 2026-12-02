import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** A GraphQL response stored for offline use. */
export interface CachedResponse<T> {
  key: string
  data: T
  savedAt: number
}

export interface PersistentCache {
  get<T>(key: string): Promise<CachedResponse<T> | undefined>
  put<T>(key: string, data: T): Promise<void>
  prune(): Promise<void>
}

interface CacheDb extends DBSchema {
  responses: { key: string; value: CachedResponse<unknown>; indexes: { savedAt: number } }
}

interface Options {
  dbName?: string
  maxAgeMs?: number
  maxEntries?: number
  now?: () => number
}

/** IndexedDB store for API responses (Cache Storage cannot hold POST responses). Failures degrade to "no cache". */
export function createPersistentCache({
  dbName = 'nextep-cache',
  maxAgeMs = 7 * 24 * 60 * 60 * 1000,
  maxEntries = 500,
  now = () => Date.now(),
}: Options = {}): PersistentCache {
  let dbPromise: Promise<IDBPDatabase<CacheDb>> | null = null

  function db() {
    if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB unavailable'))
    dbPromise ??= openDB<CacheDb>(dbName, 1, {
      upgrade(database) {
        const store = database.createObjectStore('responses', { keyPath: 'key' })
        store.createIndex('savedAt', 'savedAt')
      },
    })
    return dbPromise
  }

  return {
    async get<T>(key: string) {
      try {
        return (await (await db()).get('responses', key)) as CachedResponse<T> | undefined
      } catch {
        return undefined
      }
    },
    async put<T>(key: string, data: T) {
      try {
        await (await db()).put('responses', { key, data, savedAt: now() })
      } catch {
        // storage full or unavailable: the app keeps working online
      }
    },
    async prune() {
      try {
        const tx = (await db()).transaction('responses', 'readwrite')
        const index = tx.store.index('savedAt')
        const total = await index.count()
        let toDropByCount = Math.max(0, total - maxEntries)
        const cutoff = now() - maxAgeMs
        let cursor = await index.openCursor()
        while (cursor) {
          if (cursor.value.savedAt < cutoff || toDropByCount > 0) {
            await cursor.delete()
            if (toDropByCount > 0) toDropByCount--
          }
          cursor = await cursor.continue()
        }
        await tx.done
      } catch {
        // ignore
      }
    },
  }
}

export const persistentCache = createPersistentCache()
