export const rawMedia = {
  id: 154587,
  title: { romaji: 'Sousou no Frieren', english: 'Frieren: Beyond Journey’s End', native: '葬送のフリーレン' },
  coverImage: { large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/x.jpg', color: '#d6e4a1' },
  format: 'TV',
  status: 'FINISHED',
  episodes: 28,
  duration: 24,
  season: 'FALL',
  seasonYear: 2023,
  averageScore: 90,
  popularity: 500000,
  genres: ['Adventure', 'Drama', 'Fantasy'],
  nextAiringEpisode: null,
}

export const rawDetails = {
  ...rawMedia,
  bannerImage: 'https://s4.anilist.co/file/anilistcdn/media/anime/banner/x.jpg',
  description: 'The adventure is over but life goes on for an elf mage.<br><br>Frieren &amp; friends <i>travel</i> again.<br>\n(Source: Crunchyroll)',
  countryOfOrigin: 'JP',
  trending: 120,
  startDate: { year: 2023, month: 9, day: 29 },
  endDate: { year: 2024, month: 3, day: 22 },
  studios: { nodes: [{ name: 'Madhouse' }] },
  airingSchedule: { nodes: [] },
}

export const rawCatalogPage = {
  Page: {
    pageInfo: { total: 5000, currentPage: 1, lastPage: 209, hasNextPage: true, perPage: 24 },
    media: [rawMedia, { ...rawMedia, id: 2, title: { romaji: 'Romaji Only', english: null, native: null }, coverImage: null, format: 'WEIRD', genres: null }],
  },
}
