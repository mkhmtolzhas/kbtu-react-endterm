# Phase 0 Research: Nextep

All Technical Context unknowns are resolved below. AniList behaviour was verified with live requests on
2026-12-02; package versions were checked with `npm view` on the same date.

## R1. Toolchain versions

- **Decision**: Pin the same versions as `../livecoding_lecture`: Vite 8.3.8, React 19.3.1,
  TypeScript 6.0.3, typescript-eslint 8.74.0, ESLint 10.15.0, eslint-plugin-react-hooks 7.1.1,
  Vitest 5.1.2, jsdom 31.0.1, Testing Library (react 16.3.3, user-event 14.6.13), Tailwind 4.3.5 +
  `@tailwindcss/vite` 4.3.5, React Router 8.5.3. New: firebase 13.4.0, vite-plugin-pwa 2.0.0
  (peer `vite ^8` confirmed) + workbox-window 7.4.1, idb 8.0.4, zod 4.6.7, fake-indexeddb 6.2.8 (tests),
  `@firebase/rules-unit-testing` 6.0.0 + firebase-tools 15.37.0 (rules tests, rules deploy),
  `@fontsource-variable/inter` and `@fontsource-variable/roboto-slab` 5.3.0.
- **Rationale**: known-good combination on this machine; TS 7 is excluded because typescript-eslint 8.x
  requires TS < 6.1.
- **Alternatives**: TS 7 (breaks lint), Next.js (SSR not needed, complicates PWA and Vercel SPA story).

## R2. AniList API facts (verified)

- `POST https://graphql.anilist.co`, JSON body `{query, variables}`, no key, CORS allowed.
- Rate limit: `x-ratelimit-limit: 30`, `x-ratelimit-remaining` per response. **CORS exposes only
  `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`** — `Retry-After` is *not* readable
  from the browser. 429 handling therefore uses `X-RateLimit-Reset` (epoch seconds) when present, else a
  60 s back-off.
- Unknown `Media(id)` returns HTTP 404 with `errors[0].status = 404` and `data.Media = null` → mapped to a
  typed `NotFoundError`, distinct from network/server errors.
- `Page.pageInfo.total` is capped at 5000 by AniList; `lastPage` is consistent with it. UI shows
  "5000+" when `total === 5000` and relies on `hasNextPage` for navigation.
- Filter variables confirmed working together: `search`, `format_in`, `status`, `genre_in`, `season`,
  `seasonYear`, `averageScore_greater`, `countryOfOrigin`, `isAdult:false`, `type:ANIME`, multi-key
  `sort` (e.g. `[SCORE_DESC, TITLE_ROMAJI]`).
- `nextAiringEpisode {episode, airingAt, timeUntilAiring}` and
  `airingSchedule(notYetAired:true, perPage:N){nodes{episode airingAt}}` are available per media, and
  `Page.airingSchedules(airingAt_greater, airingAt_lesser, sort:TIME)` serves the weekly calendar.
- `episodes` is `null` for ongoing shows; `duration` can be `null`.
- `GenreCollection` returns the canonical genre list (includes "Hentai", which is excluded in UI along
  with `isAdult:false`).
- **Decision**: the genre option list is a static constant mirroring `GenreCollection` minus adult
  genres (allowed by constitution III: static enums mirroring API values; saves a request per visit).

## R3. Request pipeline: debounce, dedupe, cancel, stale guard, rate limit

- **Decision**: one `anilistClient.request(op, variables, {signal})` in `services/anilist/client.ts`:
  1. `requestKey = op.name + stableStringify(variables)`.
  2. Memory cache (Map, TTL 5 min) → return hit immediately (back/forward navigation costs 0 requests).
  3. In-flight map: identical key shares one promise (dedupe across components).
  4. Client-side token bucket (28 req / 60 s, 2 kept as headroom) queues calls; 429 pauses the bucket
     until `X-RateLimit-Reset` or 60 s and surfaces a `RateLimitedError {retryAt}`.
  5. Network success → write memory cache and IndexedDB (`persistentCache`).
  6. Network failure (offline, 5xx, 429 without retry budget) → IndexedDB fallback returns
     `{data, stale: true, savedAt}`; nothing cached → `OfflineError`.
- Hook side (`useQuery`): skips when key is unchanged, aborts the previous `AbortController` on key
  change, and checks a monotonically increasing `requestId` before committing state, so an older
  response can never overwrite a newer one even if abort is ignored. `useDebounce(search, 400)` feeds
  the key, so typing produces one request.
- **Rationale**: every graded async concept lives in two small, testable files; the rate limit (30/min)
  makes caching mandatory rather than optional.
- **Alternatives**: TanStack Query/SWR/Apollo (prohibited by constitution VII); urql (same reason).

## R4. API response caching offline (POST cannot use Cache Storage)

- **Decision**: IndexedDB via `idb`, database `nextep-cache`, store `responses` keyed by `requestKey`,
  value `{data, savedAt}`; entries older than 7 days are pruned on startup; max ~500 entries (LRU by
  `savedAt`). Strategy = network-first with stale fallback (R3 step 6) plus 5-minute memory freshness.
- **Rationale**: Workbox runtime caching keys on Request URL+method and cannot cache POST; the service
  layer owns the strategy and it is unit-testable with `fake-indexeddb`.
- **Alternatives**: rewriting GraphQL to GET (AniList GET returns 404); Workbox `BackgroundSync` (for
  writes, not reads).

## R5. Service worker, precache, images, offline page, updates

- **Decision**: `vite-plugin-pwa` with `strategies: 'generateSW'`, `registerType: 'prompt'`:
  - Precache: all build assets (JS, CSS, fonts via fontsource, icons, `index.html`).
  - `navigateFallback: '/index.html'` (denylist `/__/` for Firebase auth handler) → every route opens
    offline; the app shell decides what to render.
  - Runtime: `CacheFirst` for `^https://s4\.anilist\.co/` (`cacheName: 'anilist-images'`,
    `maxEntries: 400`, `maxAgeSeconds: 30 days`, `cacheableResponse.statuses: [0, 200]` for opaque
    `<img>` responses).
  - `cleanupOutdatedCaches: true`; precache revisions are content-hashed (cache invalidation story).
  - `useRegisterSW` from `virtual:pwa-register/react` drives an `UpdatePrompt` ("New version — Reload").
- **Offline page**: an in-app route `/offline`. Data hooks throw `OfflineError` when the network fails
  and no cached copy exists; route-level error boundary renders `OfflinePage` (with Retry and links to
  cached sections). Directly visiting `/offline` also works.
- Manifest: name "Nextep — Anime Airing Tracker", short_name "Nextep", `display: standalone`,
  `start_url: /`, `theme_color: #04306B`, `background_color: #FFFFFF`, icons 192/512 + maskable 512
  generated by `@vite-pwa/assets-generator` from one SVG.
- **Alternatives**: `injectManifest` (more code to explain, no extra benefit; kept for later if push is
  ever added); static `offline.html` (would duplicate styling; shell is always precached anyway).

## R6. Firebase usage

- **Auth**: `getAuth` with default `browserLocalPersistence`; `onAuthStateChanged` in `AuthProvider`
  exposes `{status: 'loading'|'signedIn'|'signedOut', user}`. Signup → `createUserWithEmailAndPassword`
  → `updateProfile(displayName)` → create `users/{uid}` profile doc. Firebase error codes are mapped to
  friendly messages in `services/firebase/authService.ts`.
- **Firestore**: `initializeFirestore(app, {localCache: persistentLocalCache({tabManager:
  persistentMultipleTabManager()})})` → user's list readable offline and writes queued offline;
  `metadata.hasPendingWrites` drives the "pending sync" badge (spec assumption).
- Live data via `onSnapshot` on `users/{uid}/watchlist` in `WatchlistProvider` (one subscription,
  shared by all consumers).
- Mutations that log activity use `writeBatch` (entry update + activity doc atomically).
- **Security rules** (`firestore.rules`): `match /users/{uid}/{document=**}` gated by
  `request.auth != null && request.auth.uid == uid`; per-collection field validation (see
  contracts/firestore.md); activity is create-only. Tested with `@firebase/rules-unit-testing` against
  the Firestore emulator (Java 27 present locally); deployed with `firebase deploy --only
  firestore:rules`.
- **Alternatives**: custom JWT backend (needs deployed server, out of scope); Firebase Hosting (Vercel
  chosen by user; Firebase used only for Auth/Firestore).

## R7. State management

- **Decision**: React Context, three providers: `AuthProvider`, `WatchlistProvider` (entries map,
  status, pending flag, actions; repository switches guest ↔ Firestore by auth state), `ThemeProvider`.
  Catalog/search state lives in the URL; network status via `useSyncExternalStore` (`useOnlineStatus`),
  no context needed. Component-local UI state (dialogs, form fields) stays local.
- **Rationale**: Context is the PDF's first-listed option and easiest to explain; selectors are cheap
  because consumers use derived hooks (`useWatchlistEntry(animeId)`) with `useMemo`.
- **Alternatives**: Zustand (nicer selectors, but another concept to defend; not needed at this size).

## R8. Guest watchlist and merge

- **Decision**: `services/storage/guestWatchlistStorage.ts` reads/writes `localStorage` key
  `nextep:guest-watchlist:v1`, validated with zod (corrupt data → empty list + console warning),
  cross-tab sync via `storage` event. Both guest and Firestore repositories implement one
  `WatchlistRepository` interface. On `signedIn` with a non-empty guest list, `MergeGuestDialog` offers
  merge; `mergeGuestList(guest, account)` (pure) returns entries to create (account wins on conflict);
  created in one `writeBatch`; then guest storage is cleared. Declining keeps it.

## R9. Catch-up planner algorithm

- **Decision**: pure module `src/features/planner/planner.ts` (no React, no I/O):
  - Input: `entries` (animeId, title, watched, duration|null, total|null, status), `airing`
    (per anime: aired count + future release timestamps from `airingSchedule(notYetAired)`),
    `settings` (dailyMinutes, weekdays set, priority order), `startDate` (local date), `horizonDays=365`.
  - Future releases beyond the fetched nodes are extrapolated weekly from the last known node until
    `total` (or until the horizon when total is unknown).
  - Simulation day by day from `startDate`: on selected weekdays, fill budget from the highest-priority
    show that has an episode released before the end of that day; whole episodes only; an episode
    longer than the budget is scheduled alone on an otherwise empty day and flagged `overBudget`.
  - Caught-up date = the first day at whose end the backlog (released − planned-watched, summed over
    all shows) reaches 0; episodes released after that are "keeping up", not "catching up".
  - Not reaching backlog 0 within 365 days → `{kind: 'never', minDailyMinutes}` where
    `minDailyMinutes` is found by binary search over the same simulator (15…600 min), reported to the
    user as minimum daily/weekly time.
  - Duration `null` → 24 min, flagged `estimated`.
- Default priority: fewest episodes behind first, ties by earliest next release (clarification Q3).
- Persisted: `users/{uid}/plans/current` stores settings + last computed result; any progress change
  recomputes (memoised) and re-saves the snapshot (debounced 1 s).
- Unit tests: budget respected, weekdays respected, order within show, no episode before release,
  future releases counted, over-budget episode, `never` + minimum budget, DST week, empty input.
- **Data fetch**: one batched query `Page(perPage:50){media(id_in:[…]){nextAiringEpisode
  airingSchedule(notYetAired:true, perPage:25){nodes{episode airingAt}} episodes duration status}}` for
  all "watching" ids → one request regardless of list size (≤50 watching titles; chunks of 50 above).

## R10. Status/progress transitions and validation

- **Decision**: pure `src/features/watchlist/transitions.ts`: `applyProgress(entry, anime, newWatched)`
  and `applyStatus(entry, anime, newStatus)` return the next entry + emitted activity events;
  `maxWatchable(anime) = status FINISHED ? episodes : (nextAiringEpisode?.episode − 1 ?? episodes ?? ∞)`.
  zod schemas validate forms (score 1–10 int or null, notes ≤ 1000, watched 0…max).

## R11. Dates and time zones

- **Decision**: native `Date` + `Intl.DateTimeFormat` only. Week = local Monday 00:00 → next Monday
  00:00, converted to Unix seconds for `airingAt_greater/lesser`. Local date keys `YYYY-MM-DD` built from
  local components (DST-safe day iteration by `setDate(d+1)`, never `+86400000`). Countdown via
  `useCountdown(targetEpochSec)` with a 1 s interval cleared on unmount.
- **Alternatives**: date-fns / Temporal polyfill (unneeded weight for local-only arithmetic).

## R12. Reminders

- **Decision** (clarification Q1: only while app runs): `useReleaseReminders` schedules one
  `setTimeout` to the nearest reminded `airingAt` (re-armed after each fire and on list change);
  fires `registration.showNotification` (works in installed PWA) if `Notification.permission ===
  'granted'`, else an in-app toast. Permission is requested only from the reminder toggle click.
  On app open, releases since `lastSeenAt` (localStorage via service) are shown as "released".

## R13. Styling and design tokens

- **Decision**: Tailwind 4 with `@theme` mapping tokens to CSS variables defined in
  `src/styles/tokens.css`: `--color-primary #04306B / #8FB3E8`, `--color-bg #FFFFFF / #0B1220`,
  `--color-surface #F5F7FB / #131C2E`, `--color-muted #5B6B85 / #93A3BD`, `--color-subtle #E6ECF5 /
  #1A2742`, plus semantic `success/warning/danger/info` and five watch-status colours. Dark theme via
  `[data-theme="dark"]` on `<html>` (default from `prefers-color-scheme`, toggle stored by
  `themeStorage`). Fonts: Roboto Slab (display), Inter (UI), self-hosted via fontsource (precached).
- Dashboard charts: hand-built SVG/CSS bar and donut-style breakdowns (no chart library), each segment
  a `<Link>` to filtered My list.

## R14. Deployment

- **Decision**: Vercel, `vercel.json` with `rewrites: [{source: "/(.*)", destination: "/index.html"}]`
  (filesystem assets served first), env `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
  `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`,
  `VITE_FIREBASE_APP_ID`. The Vercel domain must be added to Firebase Auth authorized domains. Firestore
  rules deployed from the repo with firebase-tools (`firebase.json`, `.firebaserc`).
