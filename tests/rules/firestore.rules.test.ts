import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, type Firestore } from 'firebase/firestore'

let env: RulesTestEnvironment

const snapshot = { title: 'Show', coverImage: '', format: 'TV', genres: ['Drama'], episodes: 12, duration: 24, season: 'FALL', seasonYear: 2026, status: 'RELEASING' }

function entry(overrides: Record<string, unknown> = {}) {
  return { animeId: 1, snapshot, status: 'watching', watched: 3, score: null, notes: '', reminder: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...overrides }
}

function plan(overrides: Record<string, unknown> = {}) {
  return {
    settings: { dailyMinutes: 60, weekdays: [0, 2], priority: [1] },
    result: { kind: 'caughtUp', caughtUpOn: '2026-12-10', minDailyMinutes: null, days: [] },
    startDate: '2026-12-02',
    generatedAt: serverTimestamp(),
    savedAt: serverTimestamp(),
    ...overrides,
  }
}

function activity(overrides: Record<string, unknown> = {}) {
  return { type: 'episodeLogged', animeId: 1, title: 'Show', details: { episode: 3 }, at: serverTimestamp(), ...overrides }
}

const alice = () => env.authenticatedContext('alice', { email: 'alice@example.com' }).firestore() as unknown as Firestore
const bob = () => env.authenticatedContext('bob', { email: 'bob@example.com' }).firestore() as unknown as Firestore
const guest = () => env.unauthenticatedContext().firestore() as unknown as Firestore

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nextep', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})

afterAll(async () => {
  await env?.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore
    await setDoc(doc(db, 'users/alice'), { email: 'alice@example.com', displayName: 'Alice', createdAt: new Date() })
    await setDoc(doc(db, 'users/alice/watchlist/1'), { ...entry(), createdAt: new Date(), updatedAt: new Date() })
    await setDoc(doc(db, 'users/alice/activity/a1'), { ...activity(), at: new Date() })
  })
})

describe('1. unauthenticated', () => {
  it('cannot read or write user data', async () => {
    await assertFails(getDoc(doc(guest(), 'users/alice')))
    await assertFails(getDoc(doc(guest(), 'users/alice/watchlist/1')))
    await assertFails(setDoc(doc(guest(), 'users/alice/watchlist/2'), entry({ animeId: 2 })))
  })
})

describe('2. owner with valid data', () => {
  it('reads and writes own documents', async () => {
    await assertSucceeds(getDoc(doc(alice(), 'users/alice/watchlist/1')))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/watchlist/2'), entry({ animeId: 2 })))
    await assertSucceeds(updateDoc(doc(alice(), 'users/alice/watchlist/1'), { watched: 4, updatedAt: serverTimestamp() }))
    await assertSucceeds(deleteDoc(doc(alice(), 'users/alice/watchlist/1')))
    await assertSucceeds(setDoc(doc(alice(), 'users/alice/plans/current'), plan()))
    await assertSucceeds(addDoc(collection(alice(), 'users/alice/activity'), activity()))
    await assertSucceeds(getDocs(collection(alice(), 'users/alice/activity')))
  })

  it('creates its profile', async () => {
    await assertSucceeds(setDoc(doc(bob(), 'users/bob'), { email: 'bob@example.com', displayName: 'Bob', createdAt: serverTimestamp() }))
  })
})

describe('3. other users', () => {
  it('cannot read or write someone else’s data', async () => {
    await assertFails(getDoc(doc(bob(), 'users/alice')))
    await assertFails(getDoc(doc(bob(), 'users/alice/watchlist/1')))
    await assertFails(getDocs(collection(bob(), 'users/alice/watchlist')))
    await assertFails(setDoc(doc(bob(), 'users/alice/watchlist/5'), entry({ animeId: 5 })))
    await assertFails(deleteDoc(doc(bob(), 'users/alice/watchlist/1')))
    await assertFails(addDoc(collection(bob(), 'users/alice/activity'), activity()))
  })
})

describe('4. listing users', () => {
  it('is denied', async () => {
    await assertFails(getDocs(collection(alice(), 'users')))
  })
})

describe('5. watchlist validation', () => {
  it.each([
    ['status outside enum', { status: 'binge' }],
    ['negative watched', { watched: -1 }],
    ['watched above cap', { watched: 5001 }],
    ['score 0', { score: 0 }],
    ['score 11', { score: 11 }],
    ['fractional score', { score: 7.5 }],
    ['notes too long', { notes: 'x'.repeat(1001) }],
    ['animeId ≠ doc id', { animeId: 3 }],
    ['unknown key', { hacked: true }],
    ['reminder not bool', { reminder: 'yes' }],
  ])('rejects %s', async (_label, overrides) => {
    await assertFails(setDoc(doc(alice(), 'users/alice/watchlist/2'), entry({ animeId: 2, ...overrides })))
  })
})

describe('6. immutable fields', () => {
  it('cannot change createdAt or email', async () => {
    await assertFails(updateDoc(doc(alice(), 'users/alice/watchlist/1'), { createdAt: new Date(0) }))
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { email: 'evil@example.com' }))
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { createdAt: new Date(0) }))
  })
})

describe('7. activity is append-only', () => {
  it('cannot update or delete activity', async () => {
    await assertFails(updateDoc(doc(alice(), 'users/alice/activity/a1'), { title: 'x' }))
    await assertFails(deleteDoc(doc(alice(), 'users/alice/activity/a1')))
  })
})

describe('8. plan validation', () => {
  it.each([
    ['too few minutes', { settings: { dailyMinutes: 10, weekdays: [0], priority: [] } }],
    ['too many minutes', { settings: { dailyMinutes: 601, weekdays: [0], priority: [] } }],
    ['no weekdays', { settings: { dailyMinutes: 60, weekdays: [], priority: [] } }],
  ])('rejects %s', async (_label, overrides) => {
    await assertFails(setDoc(doc(alice(), 'users/alice/plans/current'), plan(overrides)))
  })

  it('only allows the "current" plan id', async () => {
    await assertFails(setDoc(doc(alice(), 'users/alice/plans/other'), plan()))
  })
})

describe('9. profile validation', () => {
  it('requires a display name of 1–40 characters', async () => {
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { displayName: '' }))
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { displayName: 'x'.repeat(41) }))
    await assertSucceeds(updateDoc(doc(alice(), 'users/alice'), { displayName: 'Alice B.' }))
  })
})
