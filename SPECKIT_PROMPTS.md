# Nextep — prompts for Spec Kit

Run in order in a fresh Claude Code session started in `~/VS/Kbtu/4course/react/endterm`.
The grading requirements are in `~/Загрузки/react-End-term Project.pdf` — every agent step should read it.

When scaffolding with `npm create vite@latest .` into this non-empty folder, choose "Ignore files and
continue" — never "Remove existing files": it would delete `.claude/` and `.specify/`.

---

## 1. `/speckit-constitution`

```
Project: Nextep — an anime seasonal tracker and airing calendar (LiveChart/MyAnimeList-style) built as the
KBTU React end-term project. Individual project, graded on implementation (6 pts) and a live defense (4 pts).
The full grading requirements are in "/home/mkhmtcore/Загрузки/react-End-term Project.pdf"; read it and treat
every checkbox in it as a non-negotiable requirement.

Principles:

1. Requirements are the contract. Every item of the PDF must be traceable to code and demonstrable on the
   deployed HTTPS build: required pages, nested routes + shared layouts + dynamic routes + custom 404,
   React.lazy/Suspense for at least 3 pages, protected routes, server-side search/filters/sort/pagination,
   URL-synced state via useSearchParams, full CRUD with persistence, a business operation linking entities,
   Firebase auth, personalized persistent data, dashboard, installable PWA with offline page.
2. Strict layering. pages/ (one page per file, routing + composition only) → components/ (render and
   interact, no data access) → hooks/ (state, effects, business logic) → services/ (API, Firestore,
   cache, persistence; typed and documented data models). UI components never call fetch, Firestore or
   localStorage directly.
3. Real API, no fakes. Catalog data comes from the AniList GraphQL API with filtering, sorting and paging done
   by the API. No hardcoded arrays and no client-side filtering of an already fetched page.
4. Correct async. Every list request is debounced, deduplicated for unchanged parameters, cancellable,
   and protected against out-of-order responses (stale results never overwrite newer ones). Loading, error,
   empty and invalid-ID states are always handled visibly.
5. Users own their data. Personal data lives in Firestore under the user's uid and Firestore security rules
   enforce it server-side; a protected route alone is not security. Guests get a temporary local watchlist
   that can be merged into the account on login.
6. Offline is a feature. App shell precached, a data caching strategy for API responses and images,
   dedicated offline page, online/offline indicator, previously viewed content usable offline.
7. Own the code for the defense. Prefer hand-written hooks over libraries that hide the graded concepts
   (no TanStack Query/SWR for data fetching); every abstraction must be explainable in a few sentences.
8. Quality bar: TypeScript strict, ESLint with zero warnings, Vitest tests for services and business logic
   (catch-up planner, progress/status transitions, query param mapping), accessible forms (labels, errors
   announced), responsive from 360px to desktop. Few code comments: explanations go to README.
9. Visual identity: KBTU navy. Primary #04306B on white; dark theme with accent #8FB3E8 on #0B1220,
   surfaces #F5F7FB / #131C2E, muted text #5B6B85 / #93A3BD, subtle fill #E6ECF5 / #1A2742. Monochrome
   brand colour plus semantic status colours only. Slab serif for display headings, sans for UI.
```

---

## 2. `/speckit-specify`

```
Nextep — an anime seasonal tracker and airing calendar, in the spirit of LiveChart.me and MyAnimeList.
The core is not a "watched diary" but keeping up with currently airing anime: what airs this week, when the
next episode comes out in the user's own timezone, how far behind the user is, and a plan to catch up.

Users and access
- Guests can browse the catalog, the seasonal chart, the weekly schedule and anime details, and keep a
  temporary watchlist on this device.
- Registered users (email + password) get a persistent watchlist, catch-up plans, a dashboard and a profile.
  Signup validates the email, requires password confirmation, and the password needs at least 8 characters,
  one digit and one special character. Login, logout, a persistent session and visible auth loading/error
  states. The signed-in user is shown in the header. On first login the guest watchlist can be merged in.
- A user can never see or change another user's data.

Primary entity — Anime (from the AniList API, thousands of records)
- Catalog page with debounced text search, at least 5 filters (format, airing status, genres, season + year,
  minimum score, country of origin), sorting by at least 2 fields (popularity, score, start date, title,
  trending), pagination with selectable page size. All of it is reflected in the URL, survives refresh and
  back/forward navigation, and triggers no duplicate request when nothing changed.
- Details page fetched separately by ID with at least 7 meaningful fields: titles, cover/banner, synopsis,
  format, episodes and duration, status, season/year, studios, genres, average score, next episode number
  and a live countdown to it, plus related actions (add to list, set status). Invalid IDs show a proper
  not-found state.
- Seasonal chart: current, previous and next season.
- Weekly airing schedule: a Mon–Sun calendar of episodes airing this week in the user's local timezone.

Secondary entity — Watchlist entries (full CRUD, persisted per user)
- Create (add an anime with status), read (list with its own filters by status), update (status: planning,
  watching, completed, paused, dropped; episodes watched; score 1–10; notes), delete (with confirmation).
- Validation (progress cannot exceed aired/total episodes, score range), loading, error and success feedback.
- Status transitions are automatic where obvious: finishing the last episode of a finished show sets
  "completed"; logging an episode on a "planning" entry sets "watching".

Business operation — Catch-up planner (connects Anime and Watchlist entries)
- For the user's "watching" entries the app computes how many aired episodes are unwatched, using each
  anime's real airing data and episode duration.
- The user sets a daily time budget and which weekdays they watch. The app produces a day-by-day plan of
  which episodes to watch, accounting for new episodes that will air while catching up, and states the date
  the user will be fully caught up — or that they never will at this pace.
- The plan is saved. Marking episodes as watched (from the plan, the list or the details page) updates the
  entry's progress and recalculates the plan; the change is visible immediately.

Reminders
- Users can enable episode release reminders for watchlist entries; the app shows upcoming releases and uses
  browser notifications where the platform allows it.

Dashboard (authenticated)
- At least 4 calculated stats from the user's real data: titles in list, episodes watched, hours watched,
  mean score, completion rate, episodes behind.
- At least 2 breakdowns: by status, by genre, by format or season.
- Clicking a stat or a breakdown segment navigates to the matching filtered records.

Profile (authenticated)
- Account info (email, display name, member since), editable display name, recent activity (episodes logged,
  status changes, plans created).

Pages: Home (airing today/this week, trending this season), About, Login, Signup, Catalog, Anime details,
Seasonal chart, Weekly schedule, My list (CRUD), Catch-up planner, Dashboard, Profile, Offline, 404.
Dashboard, Profile, My list (persistent) and Planner require sign-in and redirect guests to Login.

PWA and offline
- Installable, with name, icons and display settings. Works offline for the app shell, previously opened
  catalog pages, anime details and covers, and the user's list. A dedicated offline page appears when
  something needed is not cached. Online/offline indicator; on reconnect the data refreshes.

Out of scope: social features, comments, MyAnimeList/AniList account sync, streaming video, payments.
```

---

## 3. `/speckit-plan`

```
Stack and constraints:
- Vite 8 + React 19 + TypeScript 6.0 strict (not 7: typescript-eslint 8.x requires TS < 6.1), ESLint flat
  config with react-hooks, Vitest + Testing Library + jsdom. Same versions as ../livecoding_lecture.
- React Router (data/library mode) with nested routes, a root layout, an auth layout, a protected layout,
  React.lazy + Suspense for at least Dashboard, Planner, Profile, Schedule and Details.
- Tailwind CSS 4 via @tailwindcss/vite, design tokens as CSS variables (KBTU navy palette, light + dark).
- State: React Context for auth and for the watchlist/personal data (or Zustand if it simplifies selectors);
  local UI state stays in components. Custom hooks at minimum: useDebounce, useAnimeSearch/useQuery-style
  fetch hook (loading/error/data, abort, stale-response guard, dedupe), useWatchlist, useCatchUpPlan,
  useOnlineStatus, useCountdown.
- Data source: AniList GraphQL API, https://graphql.anilist.co, POST only (GET returns 404), no key, CORS ok.
  Rate limit is currently 30 requests/minute (X-RateLimit-* headers) — debounce, dedupe and cache aggressively
  and handle 429 with Retry-After. Page(page, perPage ≤ 50) with pageInfo; Media filters: search, format_in,
  status, genre_in, season, seasonYear, averageScore_greater, countryOfOrigin, isAdult:false; sort enums such
  as POPULARITY_DESC, SCORE_DESC, START_DATE_DESC, TITLE_ROMAJI, TRENDING_DESC; nextAiringEpisode
  {episode, airingAt, timeUntilAiring}; airingSchedules(airingAt_greater, airingAt_lesser) for the weekly
  calendar. Note: Jikan (api.jikan.moe) was unreachable on 2026-12-02, do not depend on it.
- A typed service layer (services/anilist/*) maps URL search params ⇄ GraphQL variables in one place; the
  URL is the single source of truth for catalog state.
- Firebase: Authentication (email/password) and Firestore. Data under users/{uid}/watchlist/{animeId},
  users/{uid}/plans/{planId}, users/{uid}/activity/{id}; security rules restrict every path to
  request.auth.uid == uid, committed in the repo (firestore.rules) with validation of fields.
  Guest watchlist in localStorage behind a storage service, merged on login.
- PWA: vite-plugin-pwa (Workbox, injectManifest or generateSW). Cache Storage cannot store POST responses,
  so API data caching is done in the service layer with IndexedDB (network-first with fallback to cache,
  keyed by query + variables hash, TTL); covers from s4.anilist.co use Workbox CacheFirst with expiration;
  app shell precached; navigation fallback to an offline page; update prompt on new SW version.
- Deploy: Vercel (SPA rewrites to index.html, HTTPS). Firebase config via VITE_FIREBASE_* env variables,
  documented in README with setup steps, API docs and feature list.
- Planner logic is a pure, fully unit-tested module (inputs: entries, airing data, daily minutes, weekdays,
  start date; output: per-day episode list and caught-up date or "never").
```

Then `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
