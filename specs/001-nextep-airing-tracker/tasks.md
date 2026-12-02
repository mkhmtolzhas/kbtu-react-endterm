---

description: "Task list for Nextep — Anime Airing Tracker & Catch-up Planner"
---

# Tasks: Nextep — Anime Airing Tracker & Catch-up Planner

**Input**: Design documents from `specs/001-nextep-airing-tracker/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (anilist.md, firestore.md,
routes.md, hooks-and-services.md), quickstart.md

**Tests**: Included. Constitution VIII requires Vitest tests for services and business logic (catch-up
planner, progress/status transitions, query-param mapping) and constitution V requires rules enforced
server-side, so unit, hook and security-rules tests are part of the stories. Write each story's tests
first and see them fail before implementing.

**Organization**: Tasks are grouped by user story (spec.md US1–US7) so each story is an independently
demonstrable increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story the task belongs to (US1–US7)
- Paths are relative to the repository root (single Vite project, see plan.md → Project Structure)
- Constraint citations use `data-model.md Entity.field`; the canonical rule lives there

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization with pinned toolchain (research.md R1)

- [X] T001 Scaffold a Vite React-TS app at the repository root with `npm create vite@latest .` choosing "Ignore files and continue" (never "Remove existing files" — it deletes `.claude/` and `.specify/`), then pin dependency versions exactly as listed in research.md R1 and add scripts `dev`, `build` (`tsc -b && vite build`), `preview`, `typecheck`, `lint` (`eslint . --max-warnings 0`), `test` (`vitest run`), `test:rules` (`firebase emulators:exec --only firestore "vitest run --config vitest.rules.config.ts"`) in package.json
- [X] T002 [P] Configure strict TypeScript mirroring ../livecoding_lecture in tsconfig.json, tsconfig.app.json (include `src`, `tests`; types `vite/client`, `vite-plugin-pwa/react`) and tsconfig.node.json (include `vite.config.ts`, `vitest.config.ts`)
- [X] T003 [P] Configure ESLint flat config in eslint.config.js (js + typescript-eslint recommended, react-hooks, react-refresh; ignore `dist`, `specs`, `.specify`, `.claude`, `dev-dist`) with layering rules for `src/pages/**` and `src/components/**`: `no-restricted-imports` for `firebase/*`, `idb` and any path under `src/services/` (domain types are imported from `src/types/`), and `no-restricted-globals` for `fetch`, `localStorage`, `sessionStorage`, `indexedDB`, `caches` (constitution II)
- [X] T004 [P] Configure Vitest in vitest.config.ts (jsdom environment, `tests/setup.ts`, include `tests/**/*.test.{ts,tsx}`, exclude `tests/rules` from the default run), a separate vitest.rules.config.ts (environment `node`, include only `tests/rules/**/*.test.ts`, no jsdom setup, `fileParallelism: false`), and tests/setup.ts importing `fake-indexeddb/auto` and Testing Library cleanup
- [X] T005 [P] Add design tokens in src/styles/tokens.css (light/dark values from research.md R13 under `:root` and `[data-theme="dark"]`, semantic success/warning/danger/info and five watch-status colours) and Tailwind entry src/styles/index.css (`@import "tailwindcss"`, `@theme` mapping tokens, fontsource Inter + Roboto Slab, `font-display` utility for headings)
- [X] T006 [P] Create base vite.config.ts with `@vitejs/plugin-react` and `@tailwindcss/vite` (PWA plugin is added in US6)
- [X] T007 [P] Create vercel.json with SPA rewrite `/(.*)` → `/index.html`, .env.example listing the six `VITE_FIREBASE_*` names from research.md R14, and extend .gitignore with `node_modules`, `dist`, `dev-dist`, `.env.local`, `.firebase`, `*-debug.log`
- [X] T008 [P] Create firebase.json (firestore rules/indexes paths, firestore emulator port 8080), .firebaserc placeholder project alias, firestore.indexes.json (activity `at` desc single-field is automatic — keep empty indexes array)
- [X] T009 Create the empty directory skeleton from plan.md (src/app/layouts, src/pages, src/components/{ui,anime,watchlist,planner,schedule,dashboard,layout,auth}, src/hooks, src/context, src/features/{planner,watchlist,dashboard,auth,schedule,reminders,time}, src/services/{anilist,cache,firebase,storage}, src/types, tests/{unit,hooks,components,rules}) and update index.html (title "Nextep", `lang="en"`, theme-color meta `#04306B`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Domain types, request pipeline, generic hooks, UI kit, theme, Firebase init and the router
shell that every story builds on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Tests (write first)

- [X] T010 [P] Unit tests for stable request keys and memory cache TTL in tests/unit/cache.test.ts (key independent of object key order; undefined/empty values dropped; expiry after 5 min with fake timers)
- [X] T011 [P] Unit tests for IndexedDB persistent cache in tests/unit/persistentCache.test.ts using fake-indexeddb (put/get with `savedAt`, prune entries older than 7 days, cap ~500 entries by oldest `savedAt`)
- [X] T012 [P] Unit tests for the rate limiter in tests/unit/rateLimiter.test.ts (28 tokens per 60 s, queued calls resume after refill, `pauseUntil(resetEpoch)` blocks all calls)
- [X] T013 [P] Unit tests for the AniList client pipeline in tests/unit/anilistClient.test.ts with mocked `fetch`: identical concurrent calls share one fetch; memory hit makes no fetch; HTTP 404 → `NotFoundError`; 429 → `RateLimitedError` using `X-RateLimit-Reset` or 60 s; network failure with persisted copy → `{stale: true, savedAt}`; without copy → `OfflineError`; aborted signal → `AbortError` (contracts/anilist.md → Error model)
- [X] T014 [P] Hook tests for `useDebounce` and `useQuery` in tests/hooks/useQuery.test.tsx with fake timers: debounce emits once after 400 ms; unchanged key triggers no second fetch; key change aborts the previous signal; a slower older response resolving after a newer one is discarded; previous data kept while loading; `key === null` stays idle
- [X] T015 [P] Hook test for `useCountdown` in tests/hooks/useCountdown.test.tsx (ticks every second, `done` at target, interval cleared on unmount)
- [X] T016 [P] Unit tests for DST-safe local date helpers in tests/unit/localDate.test.ts (`toLocalDateKey`, `addLocalDays` across a DST change using `TZ=Europe/Berlin`, a non-hour offset zone `Asia/Kolkata` (+5:30), `startOfLocalWeek` Monday)

### Implementation

- [X] T017 [P] Define AniList domain types in src/services/anilist/types.ts: `AnimeSummary`, `AnimeDetails`, `AiringSlot`, `AiringInfo` and enums `AnimeFormat`, `AiringStatus`, `Season` exactly as data-model.md AnimeSummary.format, AnimeSummary.status, AnimeSummary.season, AnimeSummary.episodes (nullable), AnimeSummary.duration (nullable), AnimeSummary.averageScore (0–100), AnimeSummary.title (english/native nullable, display = english ?? romaji), AnimeSummary.coverImage (color nullable), AnimeSummary.seasonYear (nullable), AnimeSummary.nextAiringEpisode (nullable), AnimeDetails.bannerImage (nullable), AnimeDetails.description (nullable HTML), AnimeDetails.startDate and AnimeDetails.endDate (nullable parts), AnimeDetails.airingSchedule (≤ 25 not yet aired); re-export from src/types/index.ts
- [X] T018 [P] Define personal-data types in src/types/personal.ts: `WatchStatus`, `WatchlistEntry`, `EntrySnapshot`, `GuestList`, `CatchUpSettings`, `PlanResult`, `PlanDay`, `ActivityEvent`, `UserProfile` per data-model.md WatchlistEntry.status (enum), WatchlistEntry.snapshot, WatchlistEntry.score (int 1–10 or null), WatchlistEntry.notes (≤ 1000), CatchUpPlan.result.kind (enum), Activity.type (enum), UserProfile.displayName (1–40)
- [X] T019 [P] Implement error classes `NotFoundError`, `RateLimitedError {retryAt}`, `OfflineError`, `ApiError {status, message}` and `isAbortError` in src/services/anilist/errors.ts (contracts/anilist.md → Error model)
- [X] T020 [P] Implement `requestKey(opName, variables)` with stable stringify in src/services/cache/requestKey.ts and TTL `memoryCache` (Map, 5 min) in src/services/cache/memoryCache.ts (research.md R3)
- [X] T021 [P] Implement `persistentCache` (idb database `nextep-cache`, store `responses`, `get`, `put`, `prune()` for 7-day age and ~500 entries) in src/services/cache/persistentCache.ts (research.md R4)
- [X] T022 [P] Implement token-bucket `rateLimiter` (28/60 s, `schedule(fn)`, `pauseUntil(epochSec)`) in src/services/anilist/rateLimiter.ts
- [X] T023 Implement `anilistClient.request(op, variables, {signal})` in src/services/anilist/client.ts composing memory cache → in-flight map → rate limiter → `fetch` POST → error mapping (schema validation stays in the calling service) → persistent write / stale fallback, returning `Result<T> = {data, stale, savedAt}` (depends on T019–T022; research.md R3 steps 1–6)
- [X] T024 [P] Implement `useDebounce` in src/hooks/useDebounce.ts and `useQuery` in src/hooks/useQuery.ts with `AbortController`, monotonically increasing request id guard, unchanged-key short-circuit and `refetch` (contracts/hooks-and-services.md → Generic hooks)
- [X] T025 [P] Implement `useOnlineStatus` (useSyncExternalStore over online/offline) in src/hooks/useOnlineStatus.ts, `useRefetchOnReconnect` in src/hooks/useRefetchOnReconnect.ts, `useMediaQuery` in src/hooks/useMediaQuery.ts and `useCountdown` in src/hooks/useCountdown.ts
- [X] T026 [P] Implement local date/time helpers `toLocalDateKey`, `addLocalDays`, `startOfLocalWeek`, `toUnixSeconds`, `formatLocalTime`, `formatLocalDate` with `Intl.DateTimeFormat` in src/features/time/localDate.ts (research.md R11)
- [X] T027 [P] Build UI kit primitives in src/components/ui/: Button.tsx (variants primary/secondary/ghost/danger, loading state), Field.tsx (label, hint, error with `aria-describedby` + `aria-invalid`), Select.tsx, Checkbox.tsx, Spinner.tsx, PageSpinner.tsx, Skeleton.tsx, Badge.tsx — all styled from tokens only (constitution IX)
- [X] T028 [P] Build feedback components in src/components/ui/: ErrorState.tsx (message + Retry, rate-limit countdown when `RateLimitedError`), EmptyState.tsx (message + action), NotFoundState.tsx, StaleBadge.tsx ("Offline copy from …" from `savedAt`), Pagination.tsx (prev/next, current page, page-size select 12/24/48 per data-model.md CatalogQuery.perPage), Countdown.tsx (uses `useCountdown`, `aria-live="off"` with accessible full-text label)
- [X] T029 [P] Build accessible Dialog.tsx (native `<dialog>`, focus trap, Esc, labelled) and ConfirmDialog.tsx in src/components/ui/, and a toast system: src/context/ToastContext.tsx (provider + `useToast` with success/error/info, `role="status"` live region) and src/components/ui/Toaster.tsx
- [X] T030 [P] Implement themeStorage (`nextep:theme` light|dark|system, try/catch) in src/services/storage/themeStorage.ts, ThemeContext/ThemeProvider setting `data-theme` on `<html>` from preference or `prefers-color-scheme` in src/context/ThemeContext.tsx, `useTheme` in src/hooks/useTheme.ts and ThemeToggle in src/components/layout/ThemeToggle.tsx (FR-049)
- [X] T031 [P] Initialize Firebase in src/services/firebase/app.ts from `import.meta.env.VITE_FIREBASE_*` with a clear thrown error when missing, `getAuth`, and `initializeFirestore` with `persistentLocalCache({tabManager: persistentMultipleTabManager()})` (research.md R6); declare env types in src/vite-env.d.ts
- [X] T032 Create the root layout in src/app/layouts/RootLayout.tsx (skip link, Header, `<main>` with `<Suspense fallback={<PageSpinner/>}><Outlet/></Suspense>`, Toaster) plus src/components/layout/Header.tsx and NavBar.tsx (Home, Catalog, Seasons, Schedule, My list, Planner, Dashboard; mobile menu ≤ 640 px; ThemeToggle slot; user slot filled in US2)
- [X] T033 Create route error boundary src/app/RouteErrorBoundary.tsx (renders NotFoundState for `NotFoundError`, ErrorState otherwise; OfflineError mapping added in US6), src/pages/NotFoundPage.tsx (custom 404 with links home/catalog), the router in src/app/router.tsx (`createBrowserRouter`, RootLayout at `/`, `*` → NotFoundPage, per contracts/routes.md), src/app/providers.tsx (Theme → Toast providers) and src/main.tsx (providers + `RouterProvider`, import styles, call `persistentCache.prune()`)

**Checkpoint**: `npm run typecheck && npm run lint && npm test` pass; app shell renders with header, theme toggle and 404

---

## Phase 3: User Story 1 — Discover anime in the catalog and open its details (Priority: P1) 🎯 MVP

**Goal**: Server-side catalog with debounced search, 6 filters, 5 sorts, configurable paging, all in the
URL; separate details fetch with ≥ 7 fields and live countdown; not-found handling

**Independent Test**: quickstart.md V1–V5 as a guest

### Tests for User Story 1

- [X] T034 [P] [US1] Unit tests for URL ⇄ state ⇄ GraphQL variable mapping in tests/unit/catalogParams.test.ts: every row of data-model.md CatalogQuery (search ≤ 100 trimmed, formats, status, genres, season, year range 1940…currentYear+1, minScore 0–100 step 10, country JP/KR/CN/TW, sort mapping incl. trailing `ID` and `SEARCH_MATCH` with search, page ≥ 1, perPage 12/24/48 default 24); invalid values dropped; defaults omitted from URL; changing filters resets page
- [X] T035 [P] [US1] Unit tests for AniList response mapping in tests/unit/anilistMappers.test.ts (zod-validated fixture → `AnimeSummary`/`AnimeDetails`; description HTML → plain paragraphs; `total === 5000` → `totalCapped`; null english title falls back to romaji)
- [X] T036 [P] [US1] Integration test in tests/components/CatalogPage.test.tsx rendering CatalogPage inside a `createMemoryRouter` with `catalogService` mocked via `vi.mock`: changing a filter control updates the URL search string and resets `page`; an initial URL restores control values and calls the service once with the mapped query; "Reset filters" clears all; a stale response arriving after a newer one is not rendered

### Implementation for User Story 1

- [X] T037 [P] [US1] Add static option lists in src/services/anilist/constants.ts: formats, statuses, seasons, countries, sort options, page sizes and genres mirroring `GenreCollection` minus adult genres (research.md R2), each with a display label
- [X] T038 [P] [US1] Write GraphQL documents `AnimeCard` fragment, `CatalogPage` and `AnimeDetails` in src/services/anilist/queries.ts exactly as contracts/anilist.md §1–§2
- [X] T039 [P] [US1] Write zod schemas for `CatalogPage` and `AnimeDetails` responses in src/services/anilist/schemas.ts and mappers to `AnimeSummary`/`AnimeDetails` (display title, sanitised description, studios list, `totalCapped`) in src/services/anilist/mappers.ts
- [X] T040 [US1] Implement `parseCatalogParams(searchParams)`, `toCatalogSearchParams(query)` and `toCatalogVariables(query)` in src/services/anilist/catalogParams.ts — the single mapping for data-model.md CatalogQuery.search, CatalogQuery.formats, CatalogQuery.status, CatalogQuery.genres, CatalogQuery.season, CatalogQuery.year, CatalogQuery.minScore, CatalogQuery.country, CatalogQuery.sort, CatalogQuery.page, CatalogQuery.perPage (depends on T037)
- [X] T041 [US1] Implement `catalogService.search(query, signal)` and `catalogService.getDetails(id, signal)` (rejects non-numeric or ≤ 0 ids with `NotFoundError` before any request) in src/services/anilist/catalogService.ts (depends on T023, T038–T040)
- [X] T042 [US1] Implement `useCatalogParams()` (reads/writes via `useSearchParams`, canonicalises invalid params with `replace: true`, resets page on non-page changes) in src/hooks/useCatalogParams.ts, and `useAnimeSearch(query)` (debounced `q` via `useDebounce`, `useQuery` keyed by `requestKey`) plus `useAnimeDetails(id)` in src/hooks/useAnime.ts
- [X] T043 [P] [US1] Build anime components in src/components/anime/: AnimeCard.tsx (cover with `loading="lazy"`, display title, format, score, airing badge, next-episode line; action slot prop), AnimeGrid.tsx (responsive grid + skeletons), AiringStatusBadge.tsx
- [X] T044 [P] [US1] Build CatalogFilters.tsx (search input with label, format multi-select, status, genre multi-select, season + year, min score, country, reset; collapsible on mobile) and SortSelect.tsx (field + direction) in src/components/anime/ — props in/out only, no URL access
- [X] T045 [US1] Implement src/pages/CatalogPage.tsx composing `useCatalogParams` + `useAnimeSearch` with loading skeleton, ErrorState (Retry), EmptyState (reset filters), StaleBadge, result count ("5000+" when capped) and Pagination; when a response has no items, `page > 1` and `lastPage < page`, replace `page` with `lastPage` in the URL (`replace: true`) (depends on T042–T044)
- [X] T046 [US1] Implement src/pages/AnimeDetailsPage.tsx: banner, cover, titles (romaji/english/native), synopsis, format, episodes × duration, status, season/year, start–end dates, studios, genres, average score, popularity, next episode number with Countdown in local time, upcoming airing list; NotFoundState for invalid id; action area placeholder for US2 (FR-018, FR-019)
- [X] T047 [US1] Register `catalog` and lazy `anime/:id` routes (`React.lazy`) in src/app/router.tsx and a minimal placeholder src/pages/HomePage.tsx linking to the catalog (completed in US4)

**Checkpoint**: US1 demonstrable alone — guest can search, filter, sort, page, reload, navigate history and open details

---

## Phase 4: User Story 2 — Sign up and manage a personal watchlist (Priority: P1)

**Goal**: Firebase auth with validated signup, persistent session, protected routes; watchlist full CRUD
for accounts (Firestore) and guests (device), automatic status transitions, guest merge; owner-only rules

**Independent Test**: quickstart.md V6–V11

### Tests for User Story 2

- [X] T048 [P] [US2] Unit tests for signup/login schemas and safe redirect in tests/unit/authValidation.test.ts (invalid email; password < 8, no digit, no special char each rejected with its own message; confirmation mismatch; `safeNext` rejects `//evil`, `https://…`, accepts `/planner?x=1`)
- [X] T049 [P] [US2] Unit tests for status/progress transitions in tests/unit/transitions.test.ts covering every arrow in data-model.md WatchlistEntry → State transitions, `maxWatchable` for FINISHED / RELEASING / unknown total, and emitted activity events
- [X] T050 [P] [US2] Unit tests for entry form validation in tests/unit/entryValidation.test.ts against data-model.md WatchlistEntry.watched, WatchlistEntry.score, WatchlistEntry.notes, WatchlistEntry.status
- [X] T051 [P] [US2] Unit tests for guest merge and guest storage in tests/unit/guestWatchlist.test.ts (`mergeGuestList` account wins on conflict, no duplicates; storage round-trip; corrupt JSON → empty list; version mismatch → empty list) per data-model.md GuestListItem
- [X] T052 [P] [US2] Unit tests for My list filtering/sorting in tests/unit/listFilters.test.ts (status, genre, format filters; sorts `title`, `-updated`, `-behind`; URL parse/serialize per contracts/routes.md `/my-list`)
- [X] T053 [P] [US2] Security rules tests in tests/rules/firestore.rules.test.ts with `@firebase/rules-unit-testing` covering rows 1–9 of contracts/firestore.md → Rules table

### Implementation for User Story 2

- [X] T054 [US2] Write firestore.rules: owner-only `users/{uid}/**`; validators for data-model.md UserProfile.displayName, UserProfile.email (immutable), UserProfile.createdAt (immutable), WatchlistEntry.animeId (equals doc id), WatchlistEntry.status, WatchlistEntry.watched (rules bound 0–5000), WatchlistEntry.score, WatchlistEntry.notes, WatchlistEntry.reminder (bool), WatchlistEntry.createdAt (immutable), CatchUpPlan.settings.dailyMinutes, CatchUpPlan.settings.weekdays, Activity.type; activity create-only; plans only `current`; reject unknown keys (makes T053 pass)
- [X] T055 [P] [US2] Implement signup/login zod schemas and `safeNext(next)` in src/features/auth/validation.ts (FR-002)
- [X] T056 [P] [US2] Implement `maxWatchable`, `applyProgress`, `applyStatus` returning `{entry, events}` in src/features/watchlist/transitions.ts (data-model.md WatchlistEntry → State transitions; FR-026, FR-027)
- [X] T057 [P] [US2] Implement entry form schema (status, watched bounded by `maxWatchable`, score, notes) in src/features/watchlist/validation.ts citing data-model.md WatchlistEntry.watched, WatchlistEntry.score, WatchlistEntry.notes
- [X] T058 [P] [US2] Implement `mergeGuestList(guest, accountIds)` in src/features/watchlist/mergeGuest.ts and `filterEntries`/`sortEntries`/`parseMyListParams`/`toMyListParams` in src/features/watchlist/listFilters.ts
- [X] T059 [P] [US2] Implement guestWatchlistStorage (`nextep:guest-watchlist:v1`, zod-validated per data-model.md GuestListItem.version (must equal 1, otherwise treated as empty) and GuestListItem.items (each item validated like WatchlistEntry, ISO date strings), `read`, `write`, `clear`, `subscribe` via `storage` event) in src/services/storage/guestWatchlistStorage.ts, plus draftStorage (sessionStorage per data-model.md FormDraft.values and FormDraft.savedAt, 24 h expiry) in src/services/storage/draftStorage.ts and `useFormDraft(form, key)` in src/hooks/useFormDraft.ts
- [X] T060 [P] [US2] Implement authService (`signUp` → `createUserWithEmailAndPassword` + `updateProfile` + profile doc, `logIn`, `logOut`, `onAuthChange`, Firebase error-code → friendly message map) in src/services/firebase/authService.ts and `createProfile`/`getProfile` in src/services/firebase/profileRepository.ts (data-model.md UserProfile.createdAt server time)
- [X] T061 [P] [US2] Add `AiringForIds` query to src/services/anilist/queries.ts and implement `airingService.getAiring(ids, signal)` (ids de-duplicated and sorted ascending before chunking so every caller shares the same request key; chunks of 50; maps to `AiringInfo` with data-model.md AiringInfo.aired computed by its formula) in src/services/anilist/airingService.ts (contracts/anilist.md §5)
- [X] T062 [US2] Implement Firestore `WatchlistRepository` (subscribe with `includeMetadataChanges` → `pending`, `add` with snapshot from data-model.md WatchlistEntry.snapshot, `update`, `remove`, `importEntries`, each writing entry + Activity docs in one `writeBatch`; server timestamps for data-model.md WatchlistEntry.createdAt and WatchlistEntry.updatedAt; activity docs per data-model.md Activity.type, Activity.animeId (null when not title-related), Activity.title (null when not title-related), Activity.details (optional `from`/`to`/`episode`), Activity.at (server time)) in src/services/firebase/watchlistRepository.ts and the guest implementation in src/services/storage/guestWatchlistRepository.ts (same interface, contracts/hooks-and-services.md)
- [X] T063 [US2] Implement AuthContext/AuthProvider (`status: loading|signedIn|signedOut`, user, actions with pending/error; a `signedIn → signedOut` transition not caused by `logOut()` sets `sessionEnded` and shows the toast "Your session has ended — please sign in again") in src/context/AuthContext.tsx and `useAuth` in src/hooks/useAuth.ts; add AuthProvider to src/app/providers.tsx
- [X] T064 [US2] Implement WatchlistContext/WatchlistProvider (selects guest or Firestore repository by auth status, exposes entries map, status, `hasPendingWrites`, `mode`, `add`, `update`, `logEpisode`, `setStatus`, `remove` using transitions and toasts for success/error, reverting on failure) in src/context/WatchlistContext.tsx; hooks `useWatchlist`, `useWatchlistEntry(animeId)` in src/hooks/useWatchlist.ts (depends on T056, T062, T063)
- [X] T065 [P] [US2] Build auth forms in src/components/auth/: SignupForm.tsx (email, display name, password with live rule checklist, confirm; per-field errors announced; submit disabled while pending) and LoginForm.tsx (FR-002, FR-047)
- [X] T066 [US2] Create src/app/layouts/AuthLayout.tsx (signed-in → redirect to `safeNext(next)` or `/`) and src/app/layouts/ProtectedLayout.tsx (auth loading → PageSpinner; signed-out → `/login?next=<path+search>`), and src/pages/LoginPage.tsx, src/pages/SignupPage.tsx using the forms and `useAuth`
- [X] T067 [P] [US2] Build UserMenu.tsx (display name or email, links Profile/Dashboard, Log out with pending state) in src/components/layout/UserMenu.tsx and render it (or Login/Sign up links) in Header.tsx (FR-004)
- [X] T068 [P] [US2] Build watchlist components in src/components/watchlist/: AddToListButton.tsx (status picker, shows current status, add/update), EpisodeStepper.tsx ("+1 episode", disabled at max), EntryRow.tsx (cover, title, status, progress `watched/aired/total`, score, pending-sync badge, edit/delete), EntryEditor.tsx (Dialog form for status, watched, score, notes with per-field errors; unsaved values kept through `useFormDraft` so they survive a session end and re-login), ListFilters.tsx (status tabs + genre/format/sort selects)
- [X] T069 [US2] Implement `useMyListParams` and `useFilteredWatchlist` (memoised filter/sort of the user's complete list, `airingService` lookup for releasing entries to compute aired/behind) in src/hooks/useMyList.ts and src/pages/MyListPage.tsx: guest banner ("stored on this device — sign in to keep it") in guest mode, filters in URL, loading/error/empty states, ConfirmDialog on delete (FR-008, FR-023–FR-030)
- [X] T070 [US2] Implement `useGuestMerge` in src/hooks/useGuestMerge.ts and MergeGuestDialog.tsx in src/components/watchlist/ (count, Merge/Not now, merging state, clears guest storage after success), mounted in RootLayout.tsx (FR-009)
- [X] T071 [US2] Wire actions into US1 surfaces: AddToListButton in AnimeCard action slot (src/components/anime/AnimeCard.tsx via CatalogPage) and AddToListButton + EpisodeStepper + entry summary in src/pages/AnimeDetailsPage.tsx (FR-018, FR-030)
- [X] T072 [US2] Register `my-list`, AuthLayout (`login`, `signup`) and ProtectedLayout (empty children for now) routes in src/app/router.tsx per contracts/routes.md

**Checkpoint**: US1 + US2 work together; rules tests pass on the emulator

---

## Phase 5: User Story 3 — Build and follow a catch-up plan (Priority: P2)

**Goal**: Pure planner over watching entries + real airing data, user priority order, saved plan that
recalculates on every progress change

**Independent Test**: quickstart.md V12–V13

### Tests for User Story 3

- [X] T073 [P] [US3] Unit tests for `buildPlan` in tests/unit/planner.test.ts: day total ≤ budget; only selected weekdays; per-show episode order; no episode before its `airingAt` local day; future releases included in caught-up date; over-long episode scheduled alone and flagged `overBudget`; null duration → 24 min flagged `estimated`; `nothingBehind` when no backlog; `never` beyond 365 days with `minDailyMinutes` from binary search; priority order respected; weekly extrapolation after last known node; DST week; hand-calculated reference scenario (SC-008)
- [X] T074 [P] [US3] Unit tests for `catchUpStats` and `defaultPriority` in tests/unit/catchUp.test.ts (aired − watched, minutes behind; fewest behind first, ties by earliest next release)

### Implementation for User Story 3

- [X] T075 [P] [US3] Implement `catchUpStats(entry, airing)` in src/features/watchlist/catchUp.ts
- [X] T076 [US3] Implement `buildPlan(input)`, `minDailyMinutes(input)`, `defaultPriority(entries, airing)` and planner types in src/features/planner/planner.ts per research.md R9, honouring data-model.md CatchUpPlan.settings.dailyMinutes, CatchUpPlan.settings.weekdays (0 = Monday), CatchUpPlan.settings.priority, CatchUpPlan.result.kind, CatchUpPlan.result.caughtUpOn, CatchUpPlan.result.minDailyMinutes, CatchUpPlan.result.days (cap 120 stored days applied at save time)
- [X] T077 [P] [US3] Implement planRepository (`getPlan`, `savePlan` writing `users/{uid}/plans/current` + `planSaved` Activity on explicit save, `saveSnapshot` without activity) in src/services/firebase/planRepository.ts per data-model.md CatchUpPlan.startDate, CatchUpPlan.generatedAt, CatchUpPlan.savedAt
- [X] T078 [US3] Implement `useCatchUpPlan` in src/hooks/useCatchUpPlan.ts: loads saved settings/priority, fetches airing for watching ids via `airingService`, memoises `buildPlan`, exposes `setSettings`, `reorder`, `save`, `markWatched` (delegates to `useWatchlist().logEpisode`), and re-saves the snapshot debounced 1 s whenever a saved plan's result changes (FR-037)
- [X] T079 [P] [US3] Build planner components in src/components/planner/: PlannerSettingsForm.tsx (daily minutes 15–600 and weekday checkboxes with validation per data-model.md CatchUpPlan.settings.dailyMinutes and CatchUpPlan.settings.weekdays), PriorityList.tsx (keyboard-accessible move up/down), CatchUpSummary.tsx (per-show aired/watched/behind, total time, caught-up date, or "won't catch up at this pace — need at least N min/day on your selected days (M min/week)" where M = N × number of selected weekdays), PlanCalendar.tsx (days with items, over-budget/estimated flags, "Mark watched" on the next item per show)
- [X] T080 [US3] Implement lazy src/pages/CatchUpPlannerPage.tsx (loading/error states, "You're caught up" empty state with link to schedule, Save with feedback) and register it under ProtectedLayout at `planner` in src/app/router.tsx

**Checkpoint**: Planner works end to end and recalculates when progress changes from any surface

---

## Phase 6: User Story 4 — See what airs this week and this season (Priority: P2)

**Goal**: Weekly Mon–Sun calendar in local time, seasonal chart for previous/current/next season, Home
with today/this week/trending, About page

**Independent Test**: quickstart.md V14 plus Seasonal chart switching and Home content

### Tests for User Story 4

- [X] T081 [P] [US4] Unit tests for schedule helpers in tests/unit/week.test.ts (`weekWindow(offset, now)` Monday 00:00 → next Monday in Unix seconds; `groupByLocalDay` places a slot near midnight UTC on the correct local day for `Europe/Berlin`, `America/New_York` and `Asia/Kolkata` (+5:30); `parseScheduleParams` clamps `week` to −4…4)
- [X] T082 [P] [US4] Unit tests for season helpers in tests/unit/season.test.ts (`currentSeason(date)`, `shiftSeason` across year boundary, `parseSeasonRoute` rejects invalid year/season)

### Implementation for User Story 4

- [X] T083 [P] [US4] Implement `weekWindow`, `groupByLocalDay`, `parseScheduleParams`, `toScheduleParams` in src/features/schedule/week.ts and `currentSeason`, `shiftSeason`, `parseSeasonRoute` in src/features/schedule/season.ts
- [X] T084 [P] [US4] Add `SeasonPage` and `AiringWindow` documents to src/services/anilist/queries.ts with schemas in src/services/anilist/schemas.ts (contracts/anilist.md §3–§4)
- [X] T085 [US4] Implement `scheduleService.getWeek(from, to, signal)` following `hasNextPage` and dropping adult media in src/services/anilist/scheduleService.ts, and `catalogService.getSeason(year, season)` / `getTrendingThisSeason()` in src/services/anilist/catalogService.ts
- [X] T086 [US4] Implement hooks `useScheduleParams` and `useWeeklySchedule(weekOffset)` in src/hooks/useSchedule.ts and `useSeason(year, season)`, `useTrendingThisSeason()` in src/hooks/useSeason.ts
- [X] T087 [P] [US4] Build schedule components in src/components/schedule/: WeekGrid.tsx (7 day columns on desktop, stacked days on mobile, today highlighted), AiringSlotCard.tsx (local time, title, episode, "in my list" mark), and SeasonSwitcher.tsx in src/components/anime/ (prev/current/next links)
- [X] T088 [US4] Implement lazy src/pages/WeeklySchedulePage.tsx (week navigation, "My titles only" toggle `mine=1`, loading/error/empty) and lazy src/pages/SeasonalChartPage.tsx (`/seasons/:year/:season`, NotFoundState for invalid params, grid of AnimeCard with AddToListButton) (FR-020, FR-021)
- [X] T089 [US4] Complete src/pages/HomePage.tsx: "Airing today" (today's slice of the cached current-week result), "This week" preview linking to schedule, "Trending this season" grid (FR-022)
- [X] T090 [P] [US4] Implement lazy src/pages/AboutPage.tsx (project purpose, AniList as data source with attribution, feature list, privacy note) (FR-050)
- [X] T091 [US4] Register `schedule`, `seasons` (redirect to current), `seasons/:year/:season`, `about` routes with `React.lazy` in src/app/router.tsx

**Checkpoint**: Discovery surfaces complete for guests and users

---

## Phase 7: User Story 5 — Dashboard and profile (Priority: P3)

**Goal**: ≥ 4 statistics and ≥ 2 breakdowns from real data with navigation to filtered records; profile
with account info, display name editing and recent activity

**Independent Test**: quickstart.md V15–V16

### Tests for User Story 5

- [X] T092 [P] [US5] Unit tests for `dashboardStats` in tests/unit/stats.test.ts (titles, episodes watched, hours watched with 24-min fallback, mean score over scored entries only, completion rate = completed ÷ entries not in planning, episodes behind; breakdowns by status/genre/format with link targets from contracts/routes.md; empty list)

### Implementation for User Story 5

- [X] T093 [P] [US5] Implement `dashboardStats(entries, airing)` returning stats and `byStatus`, `byGenre`, `byFormat` segments each with its `/my-list?...` or `/planner` href in src/features/dashboard/stats.ts
- [X] T094 [P] [US5] Implement `listActivity(uid, 20)` in src/services/firebase/activityRepository.ts and `updateDisplayName(uid, name)` (Firestore + Auth `updateProfile`) in src/services/firebase/profileRepository.ts per data-model.md UserProfile.displayName and Activity.at
- [X] T095 [US5] Implement `useDashboardStats` in src/hooks/useDashboardStats.ts, `useActivity` in src/hooks/useActivity.ts and `useProfile` in src/hooks/useProfile.ts (name update refreshes AuthContext user so the header updates)
- [X] T096 [P] [US5] Build dashboard components in src/components/dashboard/: StatTile.tsx (value, label, link), Breakdown.tsx (horizontal SVG/CSS bars, each segment a `Link`, visible values, accessible table fallback)
- [X] T097 [P] [US5] Build ActivityList.tsx in src/components/profile/ (icon by data-model.md Activity.type, relative + absolute time) and DisplayNameForm.tsx (validation per data-model.md UserProfile.displayName, success/error feedback)
- [X] T098 [US5] Implement lazy src/pages/DashboardPage.tsx (6 StatTiles, status/genre/format breakdowns, empty state linking to catalog) and lazy src/pages/ProfilePage.tsx (email, display name, member since from data-model.md UserProfile.createdAt, DisplayNameForm, ActivityList); register both under ProtectedLayout in src/app/router.tsx

**Checkpoint**: All authenticated surfaces present

---

## Phase 8: User Story 6 — Install the app and use it offline (Priority: P3)

**Goal**: Installable PWA with explicit caching strategies, offline page, indicator, refetch on
reconnect and update prompt

**Independent Test**: quickstart.md V18–V21 on `npm run preview` and the deployed URL

### Implementation for User Story 6

- [X] T099 [US6] Add `VitePWA` to vite.config.ts with `strategies: 'generateSW'`, `registerType: 'prompt'`, manifest (name, short_name, `display: standalone`, `start_url`, theme/background colours, icons incl. maskable), `workbox.navigateFallback: '/index.html'` with `navigateFallbackDenylist: [/^\/__\//]`, `cleanupOutdatedCaches: true`, `globPatterns` incl. woff2, and `runtimeCaching` CacheFirst for `^https://s4\.anilist\.co/` (`anilist-images`, 400 entries, 30 days, statuses [0, 200]) exactly per research.md R5
- [X] T100 [P] [US6] Create public/logo.svg (navy monogram) and pwa-assets.config.ts for `@vite-pwa/assets-generator`; generate public/pwa-192x192.png, public/pwa-512x512.png, public/maskable-icon-512x512.png, public/apple-touch-icon-180x180.png, public/favicon.ico and link them in index.html
- [X] T101 [P] [US6] Build OfflineIndicator.tsx (uses `useOnlineStatus`, `role="status"`, visible on every page) and UpdatePrompt.tsx ("New version available — Reload" + dismiss, consuming `useAppUpdate` from src/hooks/useAppUpdate.ts which wraps `useRegisterSW` from `virtual:pwa-register/react`) in src/components/layout/, mounted in RootLayout.tsx (FR-055, FR-056)
- [X] T102 [US6] Implement src/pages/OfflinePage.tsx (explanation, Retry, links to cached sections: Catalog, My list) and map `OfflineError` to it in src/app/RouteErrorBoundary.tsx and in page-level error rendering (ErrorState delegates to OfflinePage content for `OfflineError`); register `offline` route in src/app/router.tsx (FR-054)
- [X] T103 [US6] Call `useRefetchOnReconnect(refetch)` from every data hook (useAnimeSearch, useAnimeDetails, useWeeklySchedule, useSeason, useTrendingThisSeason, airing lookups in useMyList/useCatchUpPlan/useDashboardStats) and show StaleBadge wherever `stale` is true (FR-053, FR-055)

**Checkpoint**: Offline scenarios V18–V21 pass locally in preview

---

## Phase 9: User Story 7 — Episode release reminders (Priority: P3)

**Goal**: Per-entry reminder toggle, Upcoming releases list, browser notification while the app runs
with in-app fallback

**Independent Test**: quickstart.md V17

### Tests for User Story 7

- [X] T104 [P] [US7] Unit tests for reminder scheduling in tests/unit/reminders.test.ts (`nextReminder(entries, airing, now)` picks nearest future reminded release; `releasedSince(entries, airing, lastSeenAt, now)` lists releases while closed; non-reminded and finished shows ignored)

### Implementation for User Story 7

- [X] T105 [P] [US7] Implement `nextReminder` and `releasedSince` in src/features/reminders/reminders.ts and reminderStorage (localStorage `nextep:reminders:{uid}`, try/catch) in src/services/storage/reminderStorage.ts per data-model.md ReminderBookmark.lastSeenReleaseAt
- [X] T106 [US7] Implement `useReleaseReminders` in src/hooks/useReleaseReminders.ts: upcoming list, single `setTimeout` to the nearest release re-armed on fire/list change, `registration.showNotification` when permission granted else toast, `requestPermission` only from user action, `toggle(animeId)` via `useWatchlist().update` on data-model.md WatchlistEntry.reminder (FR-038–FR-040)
- [X] T107 [P] [US7] Build ReminderToggle.tsx (bell button, `aria-pressed`, permission hint when denied/unsupported) and UpcomingReleases.tsx (reminded titles by local air time with Countdown, "released" section) in src/components/watchlist/
- [X] T108 [US7] Mount a ReminderRunner (calls `useReleaseReminders` for signed-in users) in src/app/layouts/RootLayout.tsx, add ReminderToggle to EntryRow and AnimeDetailsPage for airing entries only when `mode === 'account'` (hidden for guests), and show UpcomingReleases on MyListPage and HomePage for signed-in users

**Checkpoint**: All seven stories complete

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, accessibility/responsive pass, deployment and final verification

- [X] T109 [P] Write README.md: project description, screenshots placeholder, setup (Node, `npm ci`, `.env.local`, Firebase console steps incl. authorized domains, rules deploy), environment variable names, scripts, architecture (layers, routing tree, state, custom hooks list with one-sentence explanations), API documentation (AniList operations from contracts/anilist.md, Firestore model from contracts/firestore.md), caching & offline strategy incl. invalidation, feature list mapped to Constitution Appendix A, deployed URL and repository URL
- [X] T110 [P] Add a document-title hook `useDocumentTitle` in src/hooks/useDocumentTitle.ts and set titles on every page in src/pages/
- [X] T111 Accessibility and responsive pass across src/pages/ and src/components/: labels and error announcements on every form, focus states, keyboard reachability of filters/dialogs/priority list, WCAG AA contrast in both themes, no horizontal scroll at 360 px (FR-047, FR-048, SC-010)
- [X] T112 Run `npm run typecheck`, `npm run lint` (zero warnings), `npm test`, `npm run test:rules`, `npm run build` and fix all failures
- [X] T113 Deploy: create the Vercel project with `VITE_FIREBASE_*` env vars, add the Vercel domain to Firebase authorized domains, run `npx firebase deploy --only firestore:rules`, and record the HTTPS URL in README.md
- [X] T114 Execute quickstart.md V1–V23 on the deployed URL, measure SC-001 (catalog results < 1.5 s after typing stops, DevTools Network/Performance on Fast 4G) and SC-007 (plan for 30 entries < 1 s, `performance.now()` around `buildPlan` in a unit benchmark), fix defects, and review every Constitution Appendix A item against the deployed app, recording the result per item in README.md's feature table

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: after Setup — blocks every story
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after Foundational; T071 integrates into US1 pages (AnimeCard, AnimeDetailsPage) — if US1 is not done yet, skip T071 until it is
- **US3 (Phase 5)**: after US2 (needs watchlist entries, `airingService`, ProtectedLayout)
- **US4 (Phase 6)**: after Foundational; "in my list" marks and `mine=1` use `useWatchlistEntry` from US2 (degrade to no marks if US2 absent)
- **US5 (Phase 7)**: after US2 (and US3's `catchUpStats` for "episodes behind")
- **US6 (Phase 8)**: after Foundational; T103 touches hooks from US1–US5, so run it last within the phase
- **US7 (Phase 9)**: after US2 (and US4 for HomePage placement)
- **Polish (Phase 10)**: after all stories

### Story completion order

```text
Setup → Foundational → US1 ─┬─> US2 ─┬─> US3 ─> US5
                            │        └─> US7
                            └─> US4 (parallel with US2)
                   US6 (any time after Foundational; T103 last)
                                                   → Polish
```

### Within Each User Story

- Tests first and failing → pure features/ modules → services → hooks/context → components → pages →
  router registration
- [P] tasks touch different files; tasks editing src/app/router.tsx, RootLayout.tsx, queries.ts,
  schemas.ts or catalogService.ts are sequential across stories

---

## Parallel Examples

### Foundational

```text
T010, T011, T012, T013, T014, T015, T016   (all tests, separate files)
T017, T018, T019, T020, T021, T022         (types, errors, cache, limiter)
T024, T025, T026, T027, T028, T029, T030, T031
```

### User Story 1

```text
T034, T035, T036       tests
T037, T038, T039       constants, queries, schemas/mappers
T043, T044             components (after T040–T042 for wiring, but files are independent)
```

### User Story 2

```text
T048–T053              tests
T055, T056, T057, T058, T059, T060, T061   pure logic, storage, auth service, airing service
T065, T067, T068       components
```

### User Story 3

```text
T073, T074 → T075, T077, T079 in parallel → T076 → T078 → T080
```

### User Story 4

```text
T081, T082 → T083, T084, T087, T090 in parallel → T085 → T086 → T088, T089 → T091
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3 US1 → validate V1–V5 → deploy a preview to Vercel early to catch SPA-rewrite and CORS issues

### Incremental Delivery (graded checklist order)

1. US1 catalog (search/filters/URL) → deploy
2. US2 auth + watchlist CRUD + rules → deploy (auth/protected routes/persistence now gradable)
3. US3 planner (business operation) → deploy
4. US4 schedule/season/home/about (all required pages now exist)
5. US5 dashboard + profile
6. US6 PWA/offline (mandatory — do not leave to the last day; installability must be tested on the
   deployed HTTPS URL)
7. US7 reminders
8. Polish: README, a11y pass, quickstart V1–V23 on production

---

## Notes

- Every task names its file; tasks citing `data-model.md Entity.field` take constraints from there
- Commit after each task or logical group; keep `npm run lint` at zero warnings throughout
- Pages and components must never import from `firebase/*`, `idb` or use `fetch`/storage globals —
  ESLint (T003) fails the build if they do
