# Contract: Routes and URL state

Router: `createBrowserRouter` (React Router 8, data mode) in `src/app/router.tsx`. Lazy pages use
`React.lazy` + `<Suspense fallback={<PageSpinner/>}>` inside the layouts' `<Outlet/>`.

```text
/                         RootLayout (header, nav, OfflineIndicator, UpdatePrompt, route error boundary)
├── index                 HomePage
├── about                 AboutPage                     lazy
├── catalog               CatalogPage
├── anime/:id             AnimeDetailsPage              lazy   dynamic
├── seasons               → redirect /seasons/{currentYear}/{currentSeason}
├── seasons/:year/:season SeasonalChartPage             lazy   dynamic
├── schedule              WeeklySchedulePage            lazy
├── my-list               MyListPage (guest mode if signed out)
├── offline               OfflinePage
├── AuthLayout (signed-in users → redirect to ?next or /)
│   ├── login             LoginPage
│   └── signup            SignupPage
├── ProtectedLayout (signed-out → /login?next=<path+search>; auth loading → spinner)
│   ├── planner           CatchUpPlannerPage            lazy
│   ├── dashboard         DashboardPage                 lazy
│   └── profile           ProfilePage                   lazy
└── *                     NotFoundPage
```

Lazy pages: About, AnimeDetails, SeasonalChart, WeeklySchedule, Planner, Dashboard, Profile (7 ≥ 3).
`next` is accepted only if it starts with `/` and not `//` (open-redirect guard).

## Query parameters

| Route | Params | Notes |
|-------|--------|-------|
| `/catalog` | `q, format, status, genre, season, year, score, country, sort, page, size` | see data-model CatalogQuery |
| `/seasons/:year/:season` | `format` (optional) | invalid year/season → NotFound state |
| `/schedule` | `week` (offset, int −4…4, default 0), `mine` (`1` = my titles only) | |
| `/my-list` | `status, genre, format, sort` (`title`, `-updated`, `-behind`) | dashboard links target these |
| `/planner` | — | settings persisted in Firestore, not URL |
| `/login`, `/signup` | `next` | |

Dashboard link targets: status segment → `/my-list?status=<s>`; genre → `/my-list?genre=<g>`;
format → `/my-list?format=<f>`; "episodes behind" → `/planner`; "titles in list" → `/my-list`;
"completion rate" → `/my-list?status=completed`.

All URL ⇄ state mapping goes through `parseXParams(searchParams)` / `toXParams(state)` pure functions in
the corresponding service or feature module; pages call `useSearchParams` only via hooks
(`useCatalogParams`, `useMyListParams`, `useScheduleParams`).
