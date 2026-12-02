import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CATALOG_QUERY,
  canonicalCatalogSearch,
  parseCatalogParams,
  toCatalogSearchParams,
  toCatalogVariables,
  withCatalogPatch,
} from '@/services/anilist/catalogParams'

const now = new Date('2026-12-02T12:00:00Z')
const parse = (s: string) => parseCatalogParams(new URLSearchParams(s), now)

describe('parseCatalogParams', () => {
  it('returns defaults for an empty URL', () => {
    expect(parse('')).toEqual(DEFAULT_CATALOG_QUERY)
    expect(DEFAULT_CATALOG_QUERY).toMatchObject({ sort: '-popularity', page: 1, perPage: 24 })
  })

  it('parses every field', () => {
    const q = parse('q=frieren&format=TV,ONA&status=RELEASING&genre=Action,Drama&season=FALL&year=2026&score=70&country=JP&sort=-score&page=3&size=48')
    expect(q).toEqual({
      search: 'frieren',
      formats: ['TV', 'ONA'],
      status: 'RELEASING',
      genres: ['Action', 'Drama'],
      season: 'FALL',
      year: 2026,
      minScore: 70,
      country: 'JP',
      sort: '-score',
      page: 3,
      perPage: 48,
    })
  })

  it('trims and caps search at 100 characters', () => {
    expect(parse(`q=${encodeURIComponent('  ' + 'a'.repeat(150) + '  ')}`).search).toHaveLength(100)
  })

  it('drops invalid values', () => {
    const q = parse('format=TV,BOGUS&status=nope&genre=Action,Hentai,Fake&season=MONSOON&year=1800&score=75&country=US&sort=random&page=-2&size=13')
    expect(q).toEqual({ ...DEFAULT_CATALOG_QUERY, formats: ['TV'], genres: ['Action'] })
  })

  it('accepts the year range 1940 … next year', () => {
    expect(parse('year=1940').year).toBe(1940)
    expect(parse('year=2027').year).toBe(2027)
    expect(parse('year=2028').year).toBeNull()
  })

  it('accepts min score 0–100 in steps of 10', () => {
    expect(parse('score=0').minScore).toBe(0)
    expect(parse('score=100').minScore).toBe(100)
    expect(parse('score=110').minScore).toBeNull()
  })

  it('accepts only 12, 24, 48 per page', () => {
    expect(parse('size=12').perPage).toBe(12)
    expect(parse('size=50').perPage).toBe(24)
  })
})

describe('toCatalogSearchParams', () => {
  it('omits defaults and keeps a fixed order', () => {
    expect(toCatalogSearchParams(DEFAULT_CATALOG_QUERY).toString()).toBe('')
    const q = { ...DEFAULT_CATALOG_QUERY, genres: ['Drama', 'Action'], search: 'x', page: 2 }
    expect(toCatalogSearchParams(q).toString()).toBe('q=x&genre=Action%2CDrama&page=2')
  })

  it('round-trips', () => {
    const s = 'q=one+piece&format=TV&status=FINISHED&genre=Adventure&season=SPRING&year=2020&score=80&country=JP&sort=title&page=2&size=12'
    expect(toCatalogSearchParams(parse(s)).toString()).toBe(s)
  })

  it('canonicalises a messy URL', () => {
    expect(canonicalCatalogSearch(new URLSearchParams('size=24&page=1&genre=Drama,Action&bogus=1'), now)).toBe('genre=Action%2CDrama')
  })
})

describe('toCatalogVariables', () => {
  it('maps the default query', () => {
    expect(toCatalogVariables(DEFAULT_CATALOG_QUERY)).toEqual({ page: 1, perPage: 24, sort: ['POPULARITY_DESC', 'ID'] })
  })

  it('maps every filter to its GraphQL variable', () => {
    const vars = toCatalogVariables(parse('q=frieren&format=TV&status=RELEASING&genre=Action&season=FALL&year=2026&score=70&country=JP&sort=-score&page=2&size=48'))
    expect(vars).toEqual({
      search: 'frieren',
      format_in: ['TV'],
      status: 'RELEASING',
      genre_in: ['Action'],
      season: 'FALL',
      seasonYear: 2026,
      averageScore_greater: 69,
      countryOfOrigin: 'JP',
      sort: ['SCORE_DESC', 'ID'],
      page: 2,
      perPage: 48,
    })
  })

  it('maps every sort option', () => {
    const map: Record<string, string> = {
      '-popularity': 'POPULARITY_DESC',
      popularity: 'POPULARITY',
      '-score': 'SCORE_DESC',
      score: 'SCORE',
      '-start': 'START_DATE_DESC',
      start: 'START_DATE',
      title: 'TITLE_ROMAJI',
      '-title': 'TITLE_ROMAJI_DESC',
      '-trending': 'TRENDING_DESC',
    }
    for (const [sort, value] of Object.entries(map)) {
      expect(toCatalogVariables({ ...DEFAULT_CATALOG_QUERY, sort: sort as never }).sort).toEqual([value, 'ID'])
    }
  })

  it('prefers search relevance when searching with the default sort', () => {
    expect(toCatalogVariables({ ...DEFAULT_CATALOG_QUERY, search: 'naruto' }).sort).toEqual(['SEARCH_MATCH', 'POPULARITY_DESC', 'ID'])
  })
})

describe('withCatalogPatch', () => {
  it('resets page when anything but the page changes', () => {
    const q = { ...DEFAULT_CATALOG_QUERY, page: 4 }
    expect(withCatalogPatch(q, { status: 'FINISHED' }).page).toBe(1)
    expect(withCatalogPatch(q, { perPage: 48 }).page).toBe(1)
    expect(withCatalogPatch(q, { page: 5 }).page).toBe(5)
  })
})
