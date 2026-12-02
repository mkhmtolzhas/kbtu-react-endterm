# Contract: Hooks and service interfaces

The UI layer (pages, components) consumes only these hooks and contexts. Signatures are the
contract; bodies are implementation.

## Generic hooks (`src/hooks/`)

| Hook | Signature | Guarantees |
|------|-----------|------------|
| `useDebounce` | `<T>(value: T, delayMs = 400) => T` | trailing debounce, timer cleared on change/unmount |
| `useQuery` | `<T>(key: string \| null, fetcher: (signal) => Promise<Result<T>>) => {data, error, status: 'idle'\|'loading'\|'success'\|'error', stale, savedAt, refetch}` | `key === null` → idle; unchanged key → no request; key change aborts previous; requestId guard drops out-of-order responses; keeps previous data while loading (no flicker) |
| `useOnlineStatus` | `() => boolean` | `useSyncExternalStore` over `online`/`offline` events |
| `useRefetchOnReconnect` | `(refetch: () => void) => void` | calls refetch on offline → online transition |
| `useCountdown` | `(targetEpochSec: number \| null) => {days, hours, minutes, seconds, done}` | 1 s interval, cleared on unmount/target change |
| `useMediaQuery` | `(query: string) => boolean` | |

## Feature hooks

| Hook | Returns |
|------|---------|
| `useCatalogParams()` | `[CatalogQuery, update(partial), reset()]` — URL is the single source of truth |
| `useAnimeSearch(query)` | `useQuery` over `catalogService.search` with debounced `q` |
| `useAnimeDetails(id)` | `useQuery` over `catalogService.getDetails` |
| `useSeason(year, season)` / `useTrendingThisSeason()` | `useQuery` results |
| `useWeeklySchedule(weekOffset)` | `{days: {date, slots: AiringSlot[]}[] , ...queryState}` |
| `useAuth()` | `{status, user, signUp, logIn, logOut, error, pending}` from `AuthContext` |
| `useWatchlist()` | `{entries, status, hasPendingWrites, mode: 'guest'\|'account', add, update, logEpisode, remove}` |
| `useWatchlistEntry(animeId)` | entry or null (memoised selector) |
| `useMyListParams()` / `useFilteredWatchlist()` | URL filters for My list, filtered + sorted entries (client-side over the user's own complete list — not a paged API result) |
| `useCatchUpPlan()` | `{settings, setSettings, priority, reorder, result, stats, loading, error, save, saving, markWatched}` |
| `useDashboardStats()` | `dashboardStats(entries)` memoised |
| `useActivity()` | recent activity list with loading/error |
| `useProfile()` | `{profile, updateDisplayName, saving, error}` |
| `useReleaseReminders()` | `{upcoming, released, permission, requestPermission, toggle(animeId)}` |
| `useGuestMerge()` | `{pendingCount, merge, dismiss, merging}` |
| `useTheme()` | `{theme, setTheme}` |

## Service modules (`src/services/`)

```text
services/
├── anilist/   client.ts (request pipeline), queries.ts, schemas.ts, mappers.ts,
│              catalogParams.ts (URL ⇄ variables), catalogService.ts, scheduleService.ts,
│              airingService.ts, errors.ts, rateLimiter.ts
├── cache/     memoryCache.ts, persistentCache.ts (IndexedDB), requestKey.ts
├── firebase/  app.ts, authService.ts, watchlistRepository.ts, planRepository.ts,
│              activityRepository.ts, profileRepository.ts
└── storage/   guestWatchlistStorage.ts, themeStorage.ts, reminderStorage.ts, draftStorage.ts
```

`WatchlistRepository` (implemented by Firestore and guest storage):

```ts
interface WatchlistRepository {
  subscribe(cb: (s: {entries: WatchlistEntry[]; pending: boolean}) => void): () => void
  add(anime: AnimeSummary, status: WatchStatus): Promise<void>
  update(animeId: number, next: WatchlistEntry, events: ActivityEvent[]): Promise<void>
  remove(animeId: number): Promise<void>
}
```

## Pure business modules (`src/features/*`, 100% unit-tested)

- `planner/planner.ts`: `buildPlan(input: PlannerInput): PlanResult`, `minDailyMinutes(input)`,
  `defaultPriority(entries, airing)`.
- `watchlist/transitions.ts`: `applyProgress`, `applyStatus`, `maxWatchable`.
- `watchlist/validation.ts`: zod schemas for entry form.
- `watchlist/mergeGuest.ts`: `mergeGuestList`.
- `dashboard/stats.ts`: `dashboardStats`.
- `auth/validation.ts`: signup/login schemas (email, password ≥ 8, digit, special, confirm).
- `schedule/week.ts`: `weekWindow(offset, now)`, `groupByLocalDay(slots)`.
