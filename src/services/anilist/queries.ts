import type { Operation } from './client'

const ANIME_CARD = `
fragment AnimeCard on Media {
  id
  title { romaji english native }
  coverImage { large color }
  format status episodes duration season seasonYear averageScore popularity genres
  nextAiringEpisode { episode airingAt }
}`

export const CATALOG_PAGE: Operation = {
  name: 'CatalogPage',
  query: `query CatalogPage($page: Int, $perPage: Int, $search: String, $format_in: [MediaFormat],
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
${ANIME_CARD}`,
}

export const ANIME_DETAILS: Operation = {
  name: 'AnimeDetails',
  query: `query AnimeDetails($id: Int!) {
  Media(id: $id, type: ANIME) {
    ...AnimeCard
    bannerImage
    description(asHtml: false)
    countryOfOrigin
    trending
    startDate { year month day }
    endDate { year month day }
    studios(isMain: true) { nodes { name } }
    airingSchedule(notYetAired: true, perPage: 25) { nodes { episode airingAt } }
  }
}
${ANIME_CARD}`,
}

export const AIRING_FOR_IDS: Operation = {
  name: 'AiringForIds',
  query: `query AiringForIds($ids: [Int]) {
  Page(perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id status episodes duration
      nextAiringEpisode { episode airingAt }
      airingSchedule(notYetAired: true, perPage: 25) { nodes { episode airingAt } }
    }
  }
}`,
}

export const SEASON_PAGE: Operation = {
  name: 'SeasonPage',
  query: `query SeasonPage($season: MediaSeason, $seasonYear: Int, $page: Int, $perPage: Int, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total currentPage lastPage hasNextPage perPage }
    media(type: ANIME, isAdult: false, season: $season, seasonYear: $seasonYear, sort: $sort) {
      ...AnimeCard
    }
  }
}
${ANIME_CARD}`,
}

export const AIRING_WINDOW: Operation = {
  name: 'AiringWindow',
  query: `query AiringWindow($from: Int!, $to: Int!, $page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
      id episode airingAt
      media { ...AnimeCard isAdult }
    }
  }
}
${ANIME_CARD}`,
}

export const RELEASED_BETWEEN: Operation = {
  name: 'ReleasedBetween',
  query: `query ReleasedBetween($ids: [Int], $from: Int, $to: Int) {
  Page(perPage: 50) {
    airingSchedules(mediaId_in: $ids, airingAt_greater: $from, airingAt_lesser: $to, sort: TIME_DESC) {
      mediaId episode airingAt
    }
  }
}`,
}
