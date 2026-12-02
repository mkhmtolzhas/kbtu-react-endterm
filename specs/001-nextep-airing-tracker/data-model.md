# Phase 1 Data Model: Nextep

Types live in `src/services/**/types.ts` (TypeScript) with zod schemas wherever data crosses a trust
boundary (AniList responses, localStorage, Firestore reads). Timestamps from AniList are Unix seconds;
Firestore timestamps are `Timestamp` and converted to `Date` in the service layer.

## External (read-only) — AniList

### AnimeSummary (catalog card, seasonal chart, schedule)

| Field | Type | Notes |
|-------|------|-------|
| id | number | AniList media id |
| title | `{romaji: string; english: string \| null; native: string \| null}` | display = english ?? romaji |
| coverImage | `{large: string; color: string \| null}` | s4.anilist.co URL |
| format | `AnimeFormat` | TV, TV_SHORT, MOVIE, SPECIAL, OVA, ONA, MUSIC |
| status | `AiringStatus` | FINISHED, RELEASING, NOT_YET_RELEASED, CANCELLED, HIATUS |
| episodes | number \| null | null while unknown |
| duration | number \| null | minutes per episode |
| season / seasonYear | `Season \| null` / number \| null | WINTER, SPRING, SUMMER, FALL |
| averageScore | number \| null | 0–100 |
| popularity | number | |
| genres | string[] | |
| nextAiringEpisode | `{episode: number; airingAt: number} \| null` | |

### AnimeDetails (extends AnimeSummary)

Adds: `bannerImage: string | null`, `description: string | null` (HTML from AniList, sanitised to
plain text/paragraphs in the service), `startDate`/`endDate` (`{year, month, day}` nullable parts),
`studios: string[]` (main studios), `countryOfOrigin: string`, `trending: number`,
`airingSchedule: {episode: number; airingAt: number}[]` (next ≤ 25 not yet aired).
Details page shows ≥ 7 fields (spec FR-018).

### AiringSlot (weekly schedule)

`{id: number; episode: number; airingAt: number; anime: AnimeSummary}`.

### AiringInfo (planner input, derived)

`{animeId; aired: number; total: number | null; duration: number | null;
upcoming: {episode; airingAt}[]; status: AiringStatus}` where
`aired = status === 'FINISHED' ? episodes ?? 0 : (nextAiringEpisode?.episode ?? 1) − 1`.

### CatalogQuery (URL ⇄ variables, single mapping in `services/anilist/catalogParams.ts`)

| Field | URL param | Type / domain | Default | GraphQL variable |
|-------|-----------|---------------|---------|------------------|
| search | `q` | string, trimmed, ≤ 100 | "" (omitted) | `search` (omitted if empty) |
| formats | `format` | comma list of AnimeFormat | [] | `format_in` |
| status | `status` | AiringStatus | none | `status` |
| genres | `genre` | comma list of known genres | [] | `genre_in` |
| season | `season` | Season | none | `season` |
| year | `year` | 1940 … currentYear + 1 | none | `seasonYear` |
| minScore | `score` | 0–100 step 10 | none | `averageScore_greater` |
| country | `country` | JP, KR, CN, TW | none | `countryOfOrigin` |
| sort | `sort` | popularity, score, start, title, trending + `-`/`+` direction | `-popularity` | `sort: [<ENUM>, ID]` |
| page | `page` | int ≥ 1 | 1 | `page` |
| perPage | `size` | 12, 24, 48 | 24 | `perPage` |

Invalid values are dropped and the URL is rewritten with `replace: true` (spec edge case). Default
values are not written to the URL (canonical URLs → stable request keys). Changing any filter/search/
sort/size resets `page` to 1.

## Personal (Firestore, owner-only)

### UserProfile — `users/{uid}`

| Field | Type | Rules |
|-------|------|-------|
| email | string | set at creation, immutable |
| displayName | string | 1–40 chars |
| createdAt | Timestamp | server time at creation, immutable |

### WatchlistEntry — `users/{uid}/watchlist/{animeId}` (secondary entity)

| Field | Type | Rules |
|-------|------|-------|
| animeId | number | equals doc id |
| snapshot | `{title, coverImage, format, genres, episodes, duration, season, seasonYear, status}` | refreshed when the anime is loaded online |
| status | `WatchStatus` | planning \| watching \| completed \| paused \| dropped |
| watched | int | 0 ≤ watched ≤ maxWatchable (client), 0 ≤ watched ≤ 5000 (rules) |
| score | int \| null | 1–10 or null |
| notes | string | ≤ 1000 chars |
| reminder | boolean | default false |
| createdAt / updatedAt | Timestamp | server time; createdAt immutable |

Doc id = animeId guarantees one entry per user per anime (FR-023; double-add is idempotent).

**State transitions** (`features/watchlist/transitions.ts`):

```text
planning ──log episode──▶ watching
watching ──watched == total && anime FINISHED──▶ completed
any ──set completed && anime FINISHED──▶ completed (watched := total)
any ──manual──▶ planning | watching | paused | dropped | completed
completed ──watched decreased──▶ watching
```

`maxWatchable(anime) = FINISHED ? episodes : (nextAiringEpisode ? nextAiringEpisode.episode − 1 :
episodes ?? snapshot-based aired)`. Ongoing shows with unknown total never auto-complete.

### GuestListItem — localStorage `nextep:guest-watchlist:v1`

`{version: 1; items: Record<animeId, Omit<WatchlistEntry, 'createdAt'|'updatedAt'> &
{createdAt: string; updatedAt: string}>}` (ISO strings). Same validation as WatchlistEntry. Merge:
`mergeGuestList(guest, accountIds) → entriesToCreate` (account wins on conflict).

### CatchUpPlan — `users/{uid}/plans/current`

| Field | Type | Rules |
|-------|------|-------|
| settings.dailyMinutes | int | 15–600 |
| settings.weekdays | int[] | 1–7 values in 0…6 (0 = Monday), unique |
| settings.priority | number[] | animeIds, order = priority |
| result.kind | 'caughtUp' \| 'never' \| 'nothingBehind' | |
| result.caughtUpOn | string \| null | local `YYYY-MM-DD` |
| result.minDailyMinutes | int \| null | for 'never' |
| result.days | `PlanDay[]` (≤ 120 stored) | `{date, items: {animeId, episode, minutes, overBudget?, estimated?}[], totalMinutes}` |
| startDate | string | `YYYY-MM-DD` |
| generatedAt / savedAt | Timestamp | |

Recomputed whenever watched progress, settings or airing data change; the saved snapshot is updated
(debounced 1 s).

### Activity — `users/{uid}/activity/{autoId}` (create-only)

| Field | Type |
|-------|------|
| type | 'episodeLogged' \| 'statusChanged' \| 'planSaved' \| 'entryAdded' \| 'entryRemoved' |
| animeId | number \| null |
| title | string \| null |
| details | `{from?, to?, episode?}` |
| at | Timestamp (server) |

Profile shows the 20 newest (`orderBy('at','desc').limit(20)`).

## Client-only

- **Theme preference**: localStorage `nextep:theme` = 'light' \| 'dark' \| 'system' (themeStorage).
- **API cache**: IndexedDB `nextep-cache/responses` `{key, data, savedAt}` (research R4).
- **Reminder bookkeeping for guests**: none (reminders are signed-in only).

### ReminderBookmark — localStorage `nextep:reminders:{uid}`

| Field | Type | Rules |
|-------|------|-------|
| lastSeenReleaseAt | number | Unix seconds, ≥ 0; updated when releases are shown; device-local by design |

### FormDraft — sessionStorage `nextep:draft:{form}:{key}`

| Field | Type | Rules |
|-------|------|-------|
| values | object | unsaved form values (entry editor); cleared on successful save or explicit discard |
| savedAt | number | epoch ms; drafts older than 24 h are ignored |

## Derived (pure functions, unit-tested)

- `catchUpStats(entry, airing)` → `{aired, behind, minutesBehind}`.
- `dashboardStats(entries)` → titles, episodesWatched, hoursWatched, meanScore, completionRate,
  episodesBehind; breakdowns `byStatus`, `byGenre`, `byFormat` (each segment carries the My list
  filter it links to).
- `buildPlan(input)` → `PlanResult` (research R9).
