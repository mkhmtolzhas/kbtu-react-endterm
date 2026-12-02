# Contract: Firestore data and security rules

Collections (all owner-scoped; see data-model.md for field tables):

```text
users/{uid}                       UserProfile
users/{uid}/watchlist/{animeId}   WatchlistEntry
users/{uid}/plans/current         CatchUpPlan
users/{uid}/activity/{autoId}     Activity (create-only)
```

## Rules (`firestore.rules`, committed, deployed with firebase-tools)

Required behaviour (verified by `tests/rules/*.test.ts` on the emulator):

| # | Actor | Operation | Expected |
|---|-------|-----------|----------|
| 1 | unauthenticated | any read/write under `users/**` | denied |
| 2 | user A | read/write `users/A/**` (valid data) | allowed |
| 3 | user A | read or write anything under `users/B/**` | denied |
| 4 | user A | list `users` collection | denied |
| 5 | user A | watchlist doc with `status` outside enum, `watched` < 0 or > 5000, `score` ∉ {null, 1..10}, `notes` > 1000 chars, `animeId` ≠ doc id, unknown keys | denied |
| 6 | user A | change `createdAt` of entry or profile, or profile `email` | denied |
| 7 | user A | update or delete an activity doc | denied |
| 8 | user A | plan with `dailyMinutes` ∉ 15..600 or empty `weekdays` | denied |
| 9 | user A | profile `displayName` length ∉ 1..40 | denied |

Sketch of structure (implementation detail belongs to tasks):

```text
match /users/{uid} {
  allow read, delete: if isOwner(uid);
  allow create: if isOwner(uid) && validProfile(request.resource.data);
  allow update: if isOwner(uid) && validProfile(...) && immutable(['email','createdAt']);
  match /watchlist/{animeId} { read, delete: owner; create/update: owner && validEntry }
  match /plans/{planId}      { read, delete: owner; write: owner && planId == 'current' && validPlan }
  match /activity/{id}       { read: owner; create: owner && validActivity; update, delete: false }
}
```

## Client operations (`src/services/firebase/*`)

| Function | Firestore op | Notes |
|----------|--------------|-------|
| `subscribeWatchlist(uid, cb)` | `onSnapshot(collection)` with `includeMetadataChanges` | emits entries + `hasPendingWrites` |
| `addEntry(uid, anime, status)` | batch: `set` entry + `create` activity | idempotent by doc id |
| `updateEntry(uid, id, patch, events)` | batch: `update` entry + activity docs | patch from `transitions.ts` |
| `removeEntry(uid, id, title)` | batch: `delete` entry + activity | |
| `importEntries(uid, entries)` | batch `set` (≤ 500 per batch) | guest merge |
| `getPlan` / `savePlan(uid, plan)` | `getDoc` / `setDoc` `plans/current` + activity on explicit save | |
| `listActivity(uid, 20)` | query `orderBy('at','desc').limit(20)` | |
| `getProfile` / `createProfile` / `updateDisplayName` | `users/{uid}` + `updateProfile` in Auth | |
