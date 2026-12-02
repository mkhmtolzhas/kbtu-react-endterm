# Quickstart & Validation Guide: Nextep

## Prerequisites

- Node 22+ and npm; Java 21+ (Firestore emulator for rules tests); `npx firebase-tools` login.
- A Firebase project with Email/Password auth enabled and Firestore created (production mode).
- Vercel account linked to the GitHub repository.

## Setup

```bash
npm ci
cp .env.example .env.local        # fill VITE_FIREBASE_* (see README)
npm run dev                       # http://localhost:5173
```

Firebase: add `localhost` and the Vercel domain to Authentication → Settings → Authorized domains;
deploy rules with `npx firebase deploy --only firestore:rules`.

## Quality gates (must all pass)

```bash
npm run typecheck                 # tsc -b, strict
npm run lint                      # eslint . --max-warnings 0
npm test                          # vitest run (unit + hooks)
npm run test:rules                # firebase emulators:exec "vitest run tests/rules"
npm run build && npm run preview  # production build incl. service worker
```

## Validation scenarios (run on `npm run preview`, then on the deployed URL)

| # | Scenario | Expected | Spec |
|---|----------|----------|------|
| V1 | Catalog: type "frieren" quickly; watch DevTools Network | one POST to graphql.anilist.co after typing stops | FR-011, SC-003 |
| V2 | Set format TV, status Releasing, genre Action, year+season, min score 70, country JP, sort score, size 48, page 2; reload; Back ×2; Forward | identical URL/results after reload; history restores each step; no request on Back to cached state | FR-012–FR-016, SC-002 |
| V3 | Throttle to Slow 3G, change filters 5× within 2 s | final results match final filters; earlier requests cancelled | SC-004 |
| V4 | Open `/anime/999999999` and `/anime/abc` | "Title not found" state; `/nonexistent` → 404 page | FR-019, FR-046 |
| V5 | Details of an airing title | ≥ 7 fields, countdown ticks each second in local time | FR-018 |
| V6 | Guest: add 3 titles, open My list | guest banner, entries editable; Planner/Dashboard/Profile redirect to `/login?next=…` | FR-005, FR-008 |
| V7 | Signup with bad email, mismatched confirm, `password1` (no special) | per-field errors announced; no submit | FR-002, FR-047 |
| V8 | Signup valid → merge dialog → accept | 3 entries in account, guest list cleared, header shows user | FR-004, FR-009 |
| V9 | Edit progress above aired; score 11; delete with cancel/confirm | validation errors; delete only after confirm; toasts for success/error | FR-025–FR-029 |
| V10 | Log episode on planning entry; log final episode of finished show | auto → watching; auto → completed | FR-027 |
| V11 | Sign in as user B; copy B's ID token (DevTools → Application → IndexedDB `firebaseLocalStorageDb` → `stsTokenManager.accessToken`); `curl -H "Authorization: Bearer $TOKEN" https://firestore.googleapis.com/v1/projects/$PROJECT/databases/(default)/documents/users/$UID_A/watchlist` | HTTP 403 `PERMISSION_DENIED`; same call with B's own uid returns 200 | FR-006, SC-006 |
| V12 | Planner: 60 min, Mon/Wed/Sat; reorder priority; save; mark episode watched | plan respects budget/weekdays/order; caught-up date; recalculates instantly; persists after reload | FR-031–FR-037 |
| V13 | Planner with 15 min/day and many airing shows | "won't catch up at this pace" + minimum daily time | FR-035 |
| V14 | Schedule: change OS timezone, reload | slots move to correct local day/time; week navigation and "my titles only" work | FR-021 |
| V15 | Dashboard: compare stats with list by hand; click "dropped" segment | matches; lands on `/my-list?status=dropped` | FR-041–FR-043 |
| V16 | Profile: rename to 41 chars, then valid name; check activity | validation; header updates; activity newest first | FR-044 |
| V17 | Reminder toggle on airing title; grant permission | notification at release while app open; denied → in-app notice | FR-038–FR-040 |
| V18 | Install from address bar (Chromium); DevTools → Application → Service Workers active, Manifest valid | installs, opens standalone | FR-051 |
| V19 | Visit catalog p1 + 2 details; go Offline; reload; revisit; open unvisited title | cached pages with covers + "offline copy" badge; unvisited → Offline page; indicator shows offline | FR-052–FR-055, SC-011 |
| V20 | Go Online | indicator flips, current view refetches | FR-055 |
| V21 | Deploy new build while app open | update prompt; reload loads new version | FR-056 |
| V22 | 360 px viewport across all pages; keyboard-only signup | no horizontal scroll; forms completable | FR-047, FR-048, SC-010 |
| V23 | Reload deep links on the deployed URL (`/anime/…`, `/my-list?status=…`) | no 404 from host on reload | Deployment |

Pass = every row behaves as expected on the deployed HTTPS URL; record results in README's feature list.
