# Contract: AniList GraphQL operations

Endpoint `POST https://graphql.anilist.co`, headers `Content-Type: application/json`,
`Accept: application/json`. All operations live in `src/services/anilist/queries.ts`; responses are
validated with zod in `src/services/anilist/schemas.ts` and mapped to the types in data-model.md.

Shared fragment `AnimeCard`: `id title{romaji english native} coverImage{large color} format status
episodes duration season seasonYear averageScore popularity genres nextAiringEpisode{episode airingAt}`.

## 1. `CatalogPage` — list (FR-010–FR-016)

```graphql
query CatalogPage($page: Int, $perPage: Int, $search: String, $format_in: [MediaFormat],
  $status: MediaStatus, $genre_in: [String], $season: MediaSeason, $seasonYear: Int,
  $averageScore_greater: Int, $countryOfOrigin: CountryCode, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total currentPage lastPage hasNextPage perPage }
    media(type: ANIME, isAdult: false, search: $search, format_in: $format_in, status: $status,
      genre_in: $genre_in, season: $season, seasonYear: $seasonYear,
      averageScore_greater: $averageScore_greater, countryOfOrigin: $countryOfOrigin, sort: $sort) {
      ...AnimeCard
    }
  }
}
```

Sort mapping (`sort` URL param → enum, always followed by `ID` for stable paging):

| URL | Enum |
|-----|------|
| `-popularity` / `popularity` | POPULARITY_DESC / POPULARITY |
| `-score` / `score` | SCORE_DESC / SCORE |
| `-start` / `start` | START_DATE_DESC / START_DATE |
| `title` / `-title` | TITLE_ROMAJI / TITLE_ROMAJI_DESC |
| `-trending` | TRENDING_DESC |

Note: when `search` is set and sort is default, `SEARCH_MATCH` is prepended for relevance.

Output: `{items: AnimeSummary[], page, perPage, hasNextPage, lastPage, total, totalCapped: boolean}`.

## 2. `AnimeDetails` — details by id (FR-018, FR-019)

```graphql
query AnimeDetails($id: Int!) {
  Media(id: $id, type: ANIME) {
    ...AnimeCard bannerImage description(asHtml: false) countryOfOrigin trending
    startDate { year month day } endDate { year month day }
    studios(isMain: true) { nodes { name } }
    airingSchedule(notYetAired: true, perPage: 25) { nodes { episode airingAt } }
  }
}
```

Errors: HTTP 404 / `errors[].status == 404` → `NotFoundError`. Non-numeric or ≤ 0 `:id` is rejected
before any request (`NotFoundError` without network).

## 3. `SeasonPage` — seasonal chart and Home "trending this season" (FR-020, FR-022)

`Page(page, perPage: 50) { pageInfo{hasNextPage} media(type: ANIME, isAdult: false, season, seasonYear,
sort: [POPULARITY_DESC, ID]) { ...AnimeCard } }`. Home uses `sort: [TRENDING_DESC]`, `perPage: 12`.

## 4. `AiringWindow` — weekly schedule and Home "today / this week" (FR-021, FR-022)

```graphql
query AiringWindow($from: Int!, $to: Int!, $page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
      id episode airingAt media { ...AnimeCard isAdult }
    }
  }
}
```

`from`/`to` = local Monday 00:00 and next Monday 00:00 in Unix seconds. The service follows
`hasNextPage` (typically 3–5 pages/week) and drops `isAdult` media. Home "today" is a client-side slice
of the same cached weekly result (same request key), not a separate fetch — this is grouping of a
complete result set by day, not filtering of a paged list.

## 5. `AiringForIds` — planner and reminders (FR-031–FR-040)

```graphql
query AiringForIds($ids: [Int]) {
  Page(perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id status episodes duration nextAiringEpisode { episode airingAt }
      airingSchedule(notYetAired: true, perPage: 25) { nodes { episode airingAt } }
    }
  }
}
```

Chunks of 50 ids. Output `Record<animeId, AiringInfo>`.

## Error model (`src/services/anilist/errors.ts`)

| Class | When | UI |
|-------|------|----|
| `NotFoundError` | 404 / invalid id | "Title not found" state |
| `RateLimitedError {retryAt}` | 429 | "Too many requests, retrying in Ns" + auto retry |
| `OfflineError` | network failure, no cached copy | Offline page |
| `ApiError {status, message}` | other GraphQL/HTTP errors | Error state + Retry |
| `AbortError` | superseded request | ignored |

Successful results from the stale fallback carry `{stale: true, savedAt}` → "Offline copy from …" badge.
