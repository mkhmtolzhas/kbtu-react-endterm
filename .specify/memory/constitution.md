<!--
Sync Impact Report
- Version change: template (unversioned) → 1.0.0 (initial ratification)
- Principles (template placeholders → defined):
  - [PRINCIPLE_1] → I. Requirements Are the Contract (NON-NEGOTIABLE)
  - [PRINCIPLE_2] → II. Strict Layering
  - [PRINCIPLE_3] → III. Real API, No Fakes
  - [PRINCIPLE_4] → IV. Correct Async
  - [PRINCIPLE_5] → V. Users Own Their Data
  - added → VI. Offline Is a Feature
  - added → VII. Own the Code for the Defense
  - added → VIII. Quality Bar
  - added → IX. Visual Identity: KBTU Navy
- Added sections: Technology & Delivery Constraints; Development Workflow & Quality Gates;
  Appendix A — Requirements Traceability Checklist (transcribed from the grading PDF)
- Removed sections: none
- Templates:
  - ✅ .specify/templates/plan-template.md — "Constitution Check" gates are derived at runtime
    from this file; no edit needed
  - ✅ .specify/templates/spec-template.md — no constitution-specific tokens
  - ✅ .specify/templates/tasks-template.md — no constitution-specific tokens
- Follow-up TODOs: none
-->

# Nextep Constitution

Nextep is an anime seasonal tracker and airing calendar (LiveChart/MyAnimeList-style) built as
the KBTU React end-term project. It is an individual project graded on implementation (6 pts)
and a live, individual defense (4 pts). The source of truth for grading is
`/home/mkhmtcore/Загрузки/react-End-term Project.pdf`; Appendix A transcribes every item.

## Core Principles

### I. Requirements Are the Contract (NON-NEGOTIABLE)

- Every checkbox of the grading PDF (Appendix A) is a hard requirement. None may be dropped,
  deferred past the deadline, or satisfied "in spirit" only.
- Every requirement MUST be traceable to concrete code (file/route/hook/service) and MUST be
  demonstrable on the deployed HTTPS build, not only on localhost. Authentication, routing,
  API requests and PWA behaviour MUST work in production.
- Routing MUST use React Router with nested routes, shared layouts, dynamic routes (`:id`) and
  a custom 404 page; at least 3 pages MUST be code-split with `React.lazy` + `Suspense`; at least
  one page MUST be reachable only by authenticated users, and unauthenticated access MUST redirect
  to Login.
- All required pages MUST exist, each in its own file: Home, About, Login, Signup, Items List,
  Item Details, Dashboard, Secondary Entity Management, Profile/Favorites, Not Found.
- Three related resources MUST form one workflow: the anime catalog (primary, read via API),
  a user-owned secondary entity with full CRUD persisted in Firestore, and a business operation
  that links both, changes stored data and produces a visible result. A favourite toggle,
  counter or static form does NOT qualify as the business operation.
- Search, ≥5 filters, sorting by ≥2 fields, page number and page size MUST live in the URL via
  `useSearchParams` and survive refresh and back/forward navigation.

Rationale: the grade is a checklist plus a live demo; anything not traceable and deployable
scores zero regardless of code quality.

### II. Strict Layering

- `pages/` — one page component per file; routing, layout and composition only.
- `components/` — rendering and user interaction only; receive data and callbacks via props or
  context. Components MUST NOT call `fetch`, GraphQL clients, Firestore, Firebase Auth SDK,
  `localStorage`/`sessionStorage` or Cache API directly.
- `hooks/` — state, effects and business logic; the only layer that orchestrates services for UI.
- `services/` — API access, Firestore, caching, persistence and pure data transformations;
  every module exports typed, documented data models (TypeScript types/interfaces, and runtime
  schemas where data crosses a trust boundary).
- `styles/` (or co-located style modules) — styling separate from logic.
- Dependencies point one way only: pages → components → hooks → services. Services MUST NOT
  import React components or hooks.

Rationale: the PDF grades separation of concerns explicitly and forbids storage access in UI;
a single rule makes every review mechanical.

### III. Real API, No Fakes

- Catalog data MUST come from the AniList GraphQL API. Search, filtering, sorting and paging
  MUST be performed by the API through query variables.
- The catalog MUST expose ≥100 records reachable through the list view, a list query and a
  separate details-by-ID query (list and details fetched separately), and the details page MUST
  show ≥7 meaningful fields.
- Hardcoded data arrays and client-side filtering/sorting of an already fetched page are
  prohibited for catalog features. Static enum option lists (genres, formats, seasons) are
  allowed only when they mirror values the API accepts.
- Localhost-only APIs are prohibited; every backend the app depends on MUST be publicly reachable.

Rationale: "no client-side filtering of a fetched page" is an explicit grading rule and the
first thing a reviewer checks in the network tab.

### IV. Correct Async

- Every list request MUST be debounced (search input), deduplicated when parameters are
  unchanged, cancellable (`AbortController` or equivalent), and guarded so an older response can
  never overwrite a newer one (request id / latest-wins check).
- Every data view MUST render distinct, visible states for loading, error (with retry where it
  makes sense), empty results, and invalid or unknown IDs.
- Mutations MUST show pending, success and error feedback; failures MUST NOT leave the UI in an
  optimistic state that disagrees with persisted data.
- No unhandled promise rejections or uncaught render errors; an error boundary MUST catch
  render failures at the layout level.

Rationale: race conditions and stale responses are graded and are a standard defense question.

### V. Users Own Their Data

- Personal data (secondary entity, favourites/watchlist, business-operation results, profile
  data) MUST be stored in Firestore under the authenticated user's uid.
- Firestore security rules MUST enforce that a user can read and write only their own documents,
  and MUST validate document shape where feasible. A protected route alone is not security.
- Rules MUST be versioned in the repository and deployed alongside the app.
- Guests MAY keep a temporary local watchlist (via a service, never directly from UI); on login
  it MUST be offered for merge into the account without duplicates or data loss.
- User data MUST remain available after logout and subsequent login, on any device.
- Authentication MUST use Firebase Auth with signup (email validation, password confirmation,
  ≥8 chars, ≥1 digit, ≥1 special character), login, logout, a persistent session, and reactive
  auth state exposed through React Context; auth loading and error states MUST be handled and
  the signed-in user MUST be shown in the UI.

Rationale: the PDF requires server-side enforcement of data ownership and a guest→user path.

### VI. Offline Is a Feature

- The app MUST be an installable PWA: valid manifest (name, short name, icons incl. maskable,
  theme/background colours, `display: standalone`), a registered and active service worker, and
  a precached application shell and essential static assets.
- At least one explicit runtime caching strategy MUST cover API responses (e.g. network-first
  for AniList GraphQL) and one MUST cover images (e.g. cache-first with expiration). Strategies
  MUST be declared explicitly in configuration, never left to tool defaults.
- A dedicated offline page MUST be shown when required network resources are unavailable, an
  online/offline indicator MUST be visible app-wide, and previously viewed content MUST remain
  usable offline where appropriate.
- Cache invalidation (versioned precache, expiration, update prompt or reload on new SW) MUST be
  implemented and explainable.
- Installation, offline navigation and reconnection MUST be tested on the deployed build.

Rationale: "a manifest alone does not qualify"; caching and invalidation are demonstrated live.

### VII. Own the Code for the Defense

- Data fetching, debouncing, request deduplication and race handling MUST be implemented with
  hand-written hooks and services. TanStack Query, SWR, Apollo Client, RTK Query and similar
  libraries that hide graded concepts are prohibited.
- At least three meaningful custom hooks MUST exist, including a debounce hook, a data-fetching
  hook with loading/error/data states, and a business-logic hook.
- Global state (auth, shared personalised data) MUST live in React Context (or an approved
  store); local UI state MUST stay local. Duplicated or derived state MUST be computed
  (`useMemo`) rather than stored; callbacks passed down MUST be stable (`useCallback`) where it
  matters.
- Libraries are allowed for infrastructure that is not itself graded (router, Firebase SDK,
  service-worker generation, charts, date utilities) provided their configuration is explicit.
- Every abstraction MUST be explainable by the author in a few sentences; if it cannot be, it is
  simplified or removed.

Rationale: 4 of 10 points come from explaining and live-coding this code.

### VIII. Quality Bar

- TypeScript `strict` mode; no `any` without a justified, local exception.
- ESLint MUST pass with zero warnings and zero errors.
- Vitest unit tests MUST cover services and business logic, at minimum: the catch-up planner,
  progress/status transitions of the secondary entity, and URL query-param ↔ API-variable mapping.
- Forms MUST be accessible: every input has a label, validation errors are associated with their
  field and announced (`aria-live`/`aria-describedby`), and controls are keyboard-operable.
- Layouts MUST be responsive from 360 px wide to desktop with no horizontal scroll.
- Reusable form, card, loading-indicator and error components MUST be used consistently.
- The dashboard MUST show ≥4 calculated statistics and ≥2 data breakdowns computed from real
  user data, with interactive filtering or navigation to the underlying records.
- Code comments are minimal; explanations belong in the README.
- No broken routes, unhandled errors or non-functional controls ship.

Rationale: UI/UX and dashboard carry 1 point; strictness and tests make defense answers safe.

### IX. Visual Identity: KBTU Navy

- Light theme: primary `#04306B` on white; surface `#F5F7FB`; muted text `#5B6B85`;
  subtle fill `#E6ECF5`.
- Dark theme: accent `#8FB3E8` on `#0B1220`; surface `#131C2E`; muted text `#93A3BD`;
  subtle fill `#1A2742`.
- Colours MUST be defined once as design tokens (CSS custom properties) and consumed from there;
  hardcoded colour literals in components are prohibited.
- Palette is monochrome brand colour plus semantic status colours only (success, warning,
  danger, info, and watch statuses); no decorative extra hues.
- Typography: a slab serif for display headings, a sans-serif for all UI text.
- Both themes MUST meet WCAG AA contrast for text.

Rationale: "clean, consistent, aesthetically pleasing" is graded; a fixed token set keeps it so.

## Technology & Delivery Constraints

- Stack: React + TypeScript (strict) built with Vite; React Router; Firebase Authentication and
  Cloud Firestore; AniList GraphQL API over `fetch`; Vitest for tests; ESLint for linting.
- PWA tooling (e.g. `vite-plugin-pwa`/Workbox) is permitted under Principle VI's explicit-config rule.
- Deployment: public HTTPS host (Firebase Hosting or Vercel) with SPA rewrites so every deep link
  and the 404 route work on reload; Firestore rules deployed with the app.
- Configuration: Firebase settings via `VITE_*` environment variables; no secrets committed;
  variable names documented in README and in an `.env.example`.
- External API etiquette: respect AniList rate limits (debounce, dedupe, cache) and surface
  HTTP 429/5xx as a visible, retryable error state.
- README MUST contain: project description, setup instructions, environment variable names,
  API documentation (AniList queries used and Firestore data model), implemented-features list
  mapped to the grading checklist, deployed URL and repository URL.

## Development Workflow & Quality Gates

- Work proceeds through Spec Kit: specify → (clarify) → plan → tasks → implement. Each plan's
  "Constitution Check" MUST evaluate all nine principles; any violation MUST be justified in the
  plan's Complexity Tracking table or the design changed.
- Every spec MUST list which Appendix A items it satisfies; the union of all specs MUST cover
  Appendix A completely.
- Gates before a change is considered done: `tsc` passes, ESLint reports zero warnings, Vitest
  passes, production build succeeds.
- Gates before submission: deployed build smoke-tested end to end (signup/login/logout,
  protected redirect, search/filter/sort/paginate with URL restore, CRUD with reload persistence,
  business operation, dashboard interaction, PWA install, offline page, reconnection), and the
  Appendix A checklist reviewed item by item against the deployed URL.
- Defense readiness: the author MUST be able to walk through architecture, routing, service
  separation, custom hooks, state management, caching and invalidation without notes.

## Governance

- This constitution supersedes other practices and guidance for this repository. When it
  conflicts with a spec, plan or task, the constitution wins until amended.
- The grading PDF is the external authority; if the PDF and this document ever disagree, the
  PDF wins and this document MUST be amended to match.
- Amendments: edit this file via `/speckit-constitution`, record a Sync Impact Report, bump the
  version, and update dependent specs/plans that reference changed principles.
- Versioning (semver): MAJOR — a principle removed or redefined incompatibly; MINOR — a principle
  or section added or materially expanded; PATCH — clarifications and wording.
- Compliance review: every plan runs the Constitution Check gate before research and again after
  design; `/speckit-analyze` is run before implementation; the Appendix A checklist is reviewed
  before submission.

## Appendix A — Requirements Traceability Checklist

Transcribed from the grading PDF. Each item MUST map to code and be verified on the deployed build.

**Deployment**: public HTTPS deployment; all features (auth, routing, API, PWA) work in
production; no localhost-only APIs; works independently of the developer's machine.

**Architecture**: React Router with nested routes, shared layouts, dynamic routes, custom 404;
`React.lazy` + `Suspense` for ≥3 pages; separated pages/components/hooks/services/styles;
components only render and interact; API, transforms, caching, persistence and business logic in
services or hooks; no direct `localStorage` in UI; one file per page.

**Pages**: Home, About, Login, Signup, Items List, Item Details, Dashboard, Secondary Entity
Management, Profile/Favorites, Not Found; ≥1 authenticated-only page.

**API & data**: ≥3 related resources in a meaningful workflow. Primary: ≥100 records; list
with API-level search, ≥5 filters, sorting, pagination, all via query parameters; separate
details-by-ID; details page shows ≥7 fields. Secondary: full CRUD, persists after reload,
validation, loading/error/success feedback. Business feature: links primary and secondary,
changes data, visible result; not a toggle/counter/static form. Separate service modules with
documented models; loading, errors, empty results, invalid IDs handled; stale responses never
overwrite newer ones.

**Search**: debounced search input; ≥5 functional filters; sort by ≥2 fields; pagination with
configurable page size; all synced to URL via `useSearchParams`; preserved across refresh and
navigation; no duplicate requests for unchanged values; rapid and out-of-order responses handled.

**Auth**: Firebase Auth; signup with email validation, password confirmation, ≥8 chars, ≥1
number, ≥1 special character; login and logout; persistent session; reactive auth state via
Context; protected routes redirect to Login; auth loading/error states; signed-in user shown;
backend data secured server-side (Firestore rules).

**Personalisation & profile**: dedicated authenticated profile page; ≥1 personalised feature;
guest local temporary preferences; user-specific persistent data surviving logout/login; no
access to other users' data; view/add/update/remove personalised records; profile shows account
info and personal activity.

**State & hooks**: Context (or approved store); global vs local state separated; auth and
personalised state managed consistently; ≥3 custom hooks incl. debounce, data-fetching
(loading/error/data), business logic; correct `useState`/`useEffect`/`useMemo`/`useCallback`;
no duplicated state or redundant requests.

**PWA**: installable; manifest with name, icons, display; registered active service worker;
cached app shell and static assets; ≥1 data caching strategy; dedicated offline page;
online/offline indicator; cached content accessible offline; install/offline/reconnect tested on
the deployed app.

**UI/UX**: responsive desktop and mobile; consistent navigation and styling; reusable forms,
cards, loaders, error components; meaningful validation and feedback; dashboard with ≥4
calculated statistics and ≥2 breakdowns from real data plus interactive filtering or navigation;
no broken routes, unhandled errors or non-functional controls.

**Submission**: deployed URL; GitHub repository; README with description, setup, env variable
names, API documentation and implemented features.

**Defense**: demo of auth, CRUD, search, personalisation and business operation; explanation of
architecture, routing, services, hooks and state; demo of caching, cache invalidation, PWA
install and offline behaviour; live coding or technical Q&A.

**Version**: 1.0.0 | **Ratified**: 2026-12-02 | **Last Amended**: 2026-12-02
