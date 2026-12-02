# Nextep — Anime Airing Tracker & Catch-up Planner

Nextep is an anime seasonal tracker and airing calendar in the spirit of LiveChart.me and MyAnimeList.
Instead of a “watched” diary it focuses on keeping up with what is airing now: what airs this week,
when the next episode comes out **in your timezone**, how far behind you are, and a realistic
day-by-day plan to catch up.

KBTU React end-term project (individual).

- **Live app:** https://nextep-eight.vercel.app
- **Repository:** https://github.com/mkhmtolzhas/kbtu-react-endterm

## Features

| Area | What you get |
|------|--------------|
| Catalog | Server-side search (debounced), 6 filters (format, airing status, genres, season + year, minimum score, country), 9 sort options, page size 12/24/48 — all stored in the URL |
| Anime details | Separate fetch by id: titles, cover/banner, synopsis, format, episodes × duration, status, season, dates, studios, genres, score, popularity, country, next episode with a live countdown, upcoming episodes |
| Weekly schedule | Monday–Sunday calendar of episodes in your local timezone, week navigation, “my titles only” |
| Seasonal chart | Previous / current / next season, URL `/seasons/:year/:season` |
| My list (CRUD) | Add with a status, edit status/progress/score/notes, delete with confirmation, filters and sorting in the URL, automatic status transitions, “pending sync” when offline |
| Guest list | Guests keep a list on this device; after signing in it can be merged into the account |
| Catch-up planner | Business operation linking anime and list entries: daily budget + watch days + priority → day-by-day plan including episodes that will air meanwhile, caught-up date or “not at this pace” with the minimum time needed; saved and recalculated on every progress change |
| Reminders | Per-title release reminders, upcoming releases with countdowns, browser notifications while the app is open |
| Dashboard | 6 statistics and 3 breakdowns (status, genre, format); every number and bar links to the matching records |
| Profile | Email, display name (editable), member since, recent activity |
| PWA | Installable, precached app shell, cached covers and API responses, offline page, online/offline indicator, update prompt |

## Getting started

Requirements: Node 22+, npm, Java 21+ (only for the Firestore emulator).

```bash
npm ci
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:5173
```

### Environment variables

| Name | Description |
|------|-------------|
| `VITE_FIREBASE_API_KEY` | Firebase web app API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<project>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project id |
| `VITE_FIREBASE_STORAGE_BUCKET` | `<project>.appspot.com` (unused, kept for completeness) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender id from the web app config |
| `VITE_FIREBASE_APP_ID` | Web app id |
| `VITE_FIREBASE_USE_EMULATORS` | Optional. `true` connects to local Auth/Firestore emulators; works without real keys |

Production uses the Firebase project `task6-react` (shared with earlier course tasks, which only use
Authentication); Firestore lives in `nam5`.

Without Firebase variables the app still runs for guests (catalog, schedule, seasons, device list); account
features show a “Firebase is not configured” message.

### Firebase project setup

1. Create a Firebase project and a **Web app**; copy its config into `.env.local`.
2. Authentication → Sign-in method → enable **Email/Password** and **Google** (pick a support email).
3. Firestore → create a database in production mode.
4. Authentication → Settings → Authorized domains → add `localhost` and the Vercel domain.
5. Deploy the security rules: `npx firebase use --add <project-id>` then `npx firebase deploy --only firestore:rules`.

### Local development without a Firebase project

```bash
npx firebase emulators:start --only auth,firestore     # Auth :9199, Firestore :8180
VITE_FIREBASE_USE_EMULATORS=true npm run dev
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server |
| `npm run build` | Type-check and production build (generates the service worker) |
| `npm run preview` | Serve the production build (needed to test the PWA) |
| `npm run typecheck` | `tsc -b` in strict mode |
| `npm run lint` | ESLint with zero warnings allowed |
| `npm test` | Vitest unit, hook and component tests |
| `npm run test:rules` | Firestore security-rules tests on the emulator |
| `npm run icons` | Regenerate PWA icons from `public/logo.svg` |

## Architecture

Strict layering — dependencies only point downwards and ESLint enforces it (`no-restricted-imports` /
`no-restricted-globals` forbid `firebase`, `idb`, services, `fetch` and storage in pages and components):

```text
pages/        one page per file: routing + composition
components/   rendering and interaction only (ui/, anime/, watchlist/, planner/, schedule/, dashboard/, …)
hooks/        state, effects and business orchestration (+ context/ providers)
features/     pure domain logic — planner, transitions, validation, stats, dates (no React, no I/O)
services/     AniList client, Firestore repositories, caches, storage
types/        shared domain types
styles/       design tokens (KBTU navy, light + dark) and Tailwind entry
```

### Routing

`createBrowserRouter` with a root layout, an auth layout (redirects signed-in users) and a protected layout
(redirects guests to `/login?next=…`). Seven pages are code-split with `React.lazy` + `Suspense`.

```text
/                     Home
/about                About                 (lazy)
/catalog              Catalog
/anime/:id            Anime details         (lazy, dynamic)
/seasons/:year/:season Seasonal chart       (lazy, dynamic)
/schedule             Weekly schedule       (lazy)
/my-list              My list (guest mode when signed out)
/login, /signup       Auth layout
/planner              Protected             (lazy)
/dashboard            Protected             (lazy)
/profile              Protected             (lazy)
/offline              Offline page
*                     Custom 404
```

### State

- **AuthContext** — reactive Firebase auth state (`loading | signedIn | signedOut`), signup/login/logout and
  “Continue with Google” (popup) with pending and error state; an unexpected sign-out is reported as an ended
  session. The first Google sign-in creates the `users/{uid}` profile from the Google name; closing the popup is
  not shown as an error.
- **WatchlistContext** — one shared watchlist with the same API for guests (localStorage repository) and
  accounts (Firestore repository with a live `onSnapshot` subscription).
- **ThemeContext** and **ToastContext** for UI-wide state. Everything else (forms, dialogs) stays local.

### Custom hooks (selection)

| Hook | Explanation |
|------|-------------|
| `useDebounce` | Returns the value only after it stops changing for 400 ms |
| `useQuery` | Loads data for a key: skips unchanged keys, aborts the previous request, ignores out-of-order responses by request id, exposes loading/error/data/stale |
| `useCatalogParams` | Catalog state read from and written to the URL (`useSearchParams`) |
| `useSearchInput` | Search box text that commits to the URL after a pause |
| `useWatchlist` | Add / save / log episode / change status / remove with feedback |
| `useCatchUpPlan` | Planner settings, live plan from real airing data, saving and auto re-saving |
| `useReleaseReminders` / `useReminderRunner` | Upcoming releases and the timer that notifies |
| `useOnlineStatus`, `useRefetchOnReconnect` | Network status and refresh on reconnect |
| `useCountdown` | Seconds to an episode, updated every second |

### Request pipeline (`services/anilist/client.ts`)

memory cache (5 min) → shared in-flight request (dedupe) → client-side rate limiter (28 req/min) →
`fetch` POST → error mapping → IndexedDB write. On network failure the last saved copy is returned and
marked stale; with no copy an `OfflineError` sends the user to the offline page.

## API documentation

### AniList GraphQL (`POST https://graphql.anilist.co`)

| Operation | Used for | Key variables |
|-----------|----------|---------------|
| `CatalogPage` | Catalog list | `search`, `format_in`, `status`, `genre_in`, `season`, `seasonYear`, `averageScore_greater`, `countryOfOrigin`, `sort`, `page`, `perPage` |
| `AnimeDetails` | Details page | `id` (404 → “title not found”) |
| `SeasonPage` | Seasonal chart, trending on Home | `season`, `seasonYear`, `sort`, `page` |
| `AiringWindow` | Weekly schedule, “airing today” | `from`, `to` (local Monday 00:00 → next Monday) |
| `AiringForIds` | List progress, planner, dashboard, reminders | `ids` (sorted, ≤ 50 per request) |
| `ReleasedBetween` | Releases since the last visit | `ids`, `from`, `to` |

URL → variable mapping lives in one place: `src/services/anilist/catalogParams.ts`. Rate limit: 30
requests/minute; on HTTP 429 the client pauses until `X-RateLimit-Reset` (or 60 s) and the UI shows a
countdown.

### Firestore data model

```text
users/{uid}                       { email, displayName (1–40), createdAt }
users/{uid}/watchlist/{animeId}   { animeId, snapshot{…}, status, watched (0–5000), score (1–10|null),
                                    notes (≤1000), reminder, createdAt, updatedAt }
users/{uid}/plans/current         { settings{dailyMinutes 15–600, weekdays[1–7], priority[]},
                                    result{kind, caughtUpOn, minDailyMinutes, days[≤120]},
                                    startDate, generatedAt, savedAt }
users/{uid}/activity/{autoId}     { type, animeId|null, title|null, details{}, at }   (append-only)
```

`firestore.rules` allows each user to read and write only their own subtree, validates every field and
rejects unknown keys; activity cannot be edited or deleted. A protected route is not the security boundary —
the rules are, and `tests/rules` proves it on the emulator.

Device-only data: guest list (`nextep:guest-watchlist:v1`), theme, reminder bookmark (localStorage),
unsaved entry edits (sessionStorage), API response cache (IndexedDB `nextep-cache`).

## Caching and offline

| What | Strategy | Invalidation |
|------|----------|--------------|
| App shell, JS, CSS, fonts, icons | Workbox precache | Content-hashed revisions, `cleanupOutdatedCaches`, “new version” prompt |
| Cover and banner images (`s4.anilist.co`) | Workbox `CacheFirst` | 400 entries, 30 days |
| AniList GraphQL (POST) | Network-first in the service layer, IndexedDB fallback | Memory 5 min; IndexedDB pruned after 7 days / 500 entries |
| Your list | Firestore persistent local cache | Synced by Firestore; offline edits are queued |
| Navigation | `navigateFallback` to the shell | — |

Opening something that was never loaded while offline shows the dedicated offline page; it returns to the
requested page automatically when the connection comes back.

## Testing

- 154 Vitest tests: request pipeline, caches, rate limiter, URL mapping, mappers, transitions, validation,
  guest merge, list filters, planner (including a hand-calculated reference scenario and a performance
  check), dashboard statistics, schedule/time-zone helpers, reminders, Google sign-in helpers, hooks, the catalog and auth
  pages.
- 22 security-rules tests (`npm run test:rules`).
- Quickstart scenarios V1–V23 executed with Playwright against the deployed HTTPS build (V21 against a local
  production build, by publishing a second version while the page was open).

## Requirements checklist

| Requirement | Where |
|-------------|-------|
| Nested routes, shared layouts, dynamic routes, 404 | `src/app/router.tsx`, `src/app/layouts/*` |
| `React.lazy` + `Suspense` (7 pages) | `src/app/router.tsx` |
| Protected routes | `ProtectedLayout` |
| 100+ items, search, ≥5 filters, sorting, pagination via query params | Catalog, `catalogParams.ts` |
| Details with ≥7 fields, separate fetch, invalid ids | `AnimeDetailsPage`, `catalogService.getDetails` |
| Secondary entity CRUD with validation and feedback | My list, `WatchlistContext`, `EntryEditor` |
| Business operation | Catch-up planner (`features/planner`) |
| Debounce, dedupe, stale-response protection | `useDebounce`, `useQuery`, `client.ts` |
| Firebase auth, signup rules, persistent session, Context | `AuthContext`, `features/auth/validation.ts` |
| Google sign-in (OAuth) | `authService.logInWithGoogle`, `useGoogleSignIn`, `GoogleSignIn` |
| User data in Firestore, server-side security | `firestore.rules`, `tests/rules` |
| Guest local data + merge | `guestWatchlistStorage`, `MergeGuestDialog` |
| Profile + personal activity | `ProfilePage` |
| Dashboard: ≥4 stats, ≥2 breakdowns, navigation | `DashboardPage`, `features/dashboard/stats.ts` |
| PWA: manifest, service worker, caching, offline page, indicator | `vite.config.ts`, `OfflinePage`, `OfflineIndicator` |
| Responsive 360 px → desktop, accessible forms | Verified with Playwright at 360 px in both themes |

## Deployment (Vercel)

1. Import the repository in Vercel (framework preset: Vite).
2. Add the `VITE_FIREBASE_*` variables in Project → Settings → Environment Variables.
3. Deploy. `vercel.json` rewrites every route to `index.html` so deep links work on reload.
4. Add the Vercel domain to Firebase Authorized domains and deploy the Firestore rules (see above).
