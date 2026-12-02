# Implementation Plan: Nextep — Anime Airing Tracker & Catch-up Planner

**Branch**: `main` (spec dir `001-nextep-airing-tracker`) | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-nextep-airing-tracker/spec.md`

## Summary

A single-page React PWA that tracks currently airing anime: server-side catalog search over AniList
GraphQL, per-user watchlist CRUD in Firestore (guest list in localStorage with merge on login), a pure
catch-up planner that schedules unwatched and upcoming episodes into the user's daily time budget,
weekly airing calendar in local time, dashboard, profile and in-app release reminders. Async
correctness (debounce, dedupe, abort, stale guard, rate limiting) lives in one hand-written request
pipeline and one `useQuery` hook; offline works through a precached shell, CacheFirst images and an
IndexedDB network-first cache for GraphQL POST responses. Deployed on Vercel over HTTPS.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), React 19.3.1, ES2023 target

**Primary Dependencies**: Vite 8.3.8, React Router 8.5.3 (data mode), Tailwind CSS 4.3.5 via
`@tailwindcss/vite`, firebase 13.4.0 (Auth + Firestore), vite-plugin-pwa 2.0.0 + workbox-window 7.4.1,
idb 8.0.4, zod 4.6.7, fontsource Inter + Roboto Slab

**Storage**: Cloud Firestore (per-user data, offline persistence); IndexedDB (API response cache);
Cache Storage (precache + images); localStorage behind services (guest list, theme, reminder bookmark)

**Testing**: Vitest 5.1.2 + jsdom 31 + Testing Library (unit, hooks, components); fake-indexeddb;
`@firebase/rules-unit-testing` 6.0.0 on the Firestore emulator (firebase-tools 15.37.0); manual
quickstart scenarios on the deployed build

**Target Platform**: Evergreen browsers (Chromium, Firefox, Safari) desktop and mobile, ≥ 360 px;
installable PWA (Chromium/Android/Edge; iOS add-to-home-screen)

**Project Type**: Web application — client-only SPA + managed backend (Firebase), no custom server

**Performance Goals**: catalog results < 1.5 s after typing stops (SC-001); planner ≤ 1 s for 30
entries (SC-007); 60 fps countdowns; ≤ 28 AniList requests/min client-side

**Constraints**: AniList 30 req/min, `Retry-After` not CORS-exposed (use `X-RateLimit-Reset`);
`pageInfo.total` capped at 5000; GraphQL is POST-only (no Cache Storage); Firebase free tier (no Cloud
Functions); offline-capable; ESLint zero warnings

**Scale/Scope**: 14 pages, ~5000+ catalog titles, single user per account with up to a few hundred
list entries; defense-sized codebase (~60 source files)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-research | Post-design |
|-----------|------|--------------|-------------|
| I. Requirements are the contract | Every Appendix A item mapped (spec coverage table + quickstart V1–V23); nested/layout/dynamic/404/lazy(7)/protected routes in contracts/routes.md | ✅ | ✅ |
| II. Strict layering | pages → components → hooks (incl. `context/`) → services (incl. pure `features/`); UI never touches fetch/Firestore/storage (contracts/hooks-and-services.md); ESLint `no-restricted-imports` enforces it | ✅ | ✅ |
| III. Real API, no fakes | Catalog/season/schedule/details from AniList with server-side filters/sort/paging (contracts/anilist.md). My list filters run over the user's own complete list (not a paged API result); Home "today" groups a complete weekly result — both allowed | ✅ | ✅ |
| IV. Correct async | Pipeline: debounce → key dedupe → in-flight share → abort → requestId guard → rate limiter; loading/error/empty/not-found states (research R3) | ✅ | ✅ |
| V. Users own their data | Owner-only rules with field validation, rules tests on emulator; guest list + merge (contracts/firestore.md, R8) | ✅ | ✅ |
| VI. Offline is a feature | Precache shell, CacheFirst covers, IndexedDB network-first for POST, offline route, indicator, refetch on reconnect, update prompt, explicit Workbox config (R4, R5) | ✅ | ✅ |
| VII. Own the code | No TanStack Query/SWR/Apollo; hand-written `useQuery`, `useDebounce`, business hooks; Context over Zustand (R7) | ✅ | ✅ |
| VIII. Quality bar | TS strict, lint 0 warnings, Vitest for planner/transitions/params/stats/merge/validation, accessible forms, 360 px | ✅ | ✅ |
| IX. Visual identity | Tokens in `styles/tokens.css` via Tailwind `@theme`, light/dark, slab + sans fonts, semantic colours only (R13) | ✅ | ✅ |

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-nextep-airing-tracker/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1: anilist.md, firestore.md, routes.md, hooks-and-services.md
├── checklists/          # requirements.md (spec quality)
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
index.html
vite.config.ts                 # react, tailwind, VitePWA (generateSW config, runtimeCaching)
vercel.json                    # SPA rewrites
firebase.json  .firebaserc  firestore.rules  firestore.indexes.json
.env.example                   # VITE_FIREBASE_* names
eslint.config.js  tsconfig*.json  vitest.config.ts
public/                        # icons (generated), favicon, robots.txt
src/
├── main.tsx
├── app/                       # router.tsx, providers.tsx, layouts/ (RootLayout, AuthLayout, ProtectedLayout)
├── pages/                     # one file per page: HomePage, AboutPage, LoginPage, SignupPage,
│                              # CatalogPage, AnimeDetailsPage, SeasonalChartPage, WeeklySchedulePage,
│                              # MyListPage, CatchUpPlannerPage, DashboardPage, ProfilePage,
│                              # OfflinePage, NotFoundPage
├── components/
│   ├── ui/                    # Button, Field, Select, Dialog, Toast, Spinner, Skeleton, ErrorState,
│   │                          # EmptyState, Badge, Pagination, Countdown
│   ├── anime/                 # AnimeCard, AnimeGrid, CatalogFilters, SortSelect, StatusBadge
│   ├── watchlist/             # EntryRow, EntryEditor, AddToListButton, MergeGuestDialog
│   ├── planner/               # PlannerSettingsForm, PriorityList, PlanCalendar
│   ├── schedule/              # WeekGrid, AiringSlotCard
│   ├── dashboard/             # StatTile, Breakdown
│   └── layout/                # Header, NavBar, UserMenu, OfflineIndicator, UpdatePrompt, ThemeToggle
├── hooks/                     # useDebounce, useQuery, useOnlineStatus, useRefetchOnReconnect,
│                              # useCountdown, useMediaQuery + feature hooks (contracts)
├── context/                   # AuthContext, WatchlistContext, ThemeContext (+ providers)
├── features/                  # pure business logic: planner/, watchlist/, dashboard/, auth/, schedule/
├── services/                  # anilist/, cache/, firebase/, storage/ (contracts/hooks-and-services.md)
├── types/                     # shared domain types re-exported from services
└── styles/                    # tokens.css, index.css (Tailwind entry, @theme)
tests/
├── unit/                      # features/*, services/anilist/catalogParams, cache, rateLimiter
├── hooks/                     # useDebounce, useQuery (stale/abort/dedupe with fake timers)
├── components/                # SignupForm a11y/validation, CatalogFilters URL sync
└── rules/                     # Firestore security rules (emulator)
```

**Structure Decision**: Single Vite project at repo root (no backend folder: Firebase is managed).
Layer mapping to constitution II: `features/` is part of the **services layer** (pure domain services:
no React, no I/O) and `context/` is part of the **hooks layer** (providers that own shared state and
expose it through custom hooks). Dependency direction stays pages → components → hooks/context →
services/features.
`features/` holds framework-free business logic so it is unit-testable and explainable in isolation;
`services/` is the only layer importing `firebase/*`, `idb` or touching `fetch`/`localStorage` —
enforced by ESLint `no-restricted-imports`/`no-restricted-globals` for `src/pages` and
`src/components`.

## Complexity Tracking

No constitution violations.
