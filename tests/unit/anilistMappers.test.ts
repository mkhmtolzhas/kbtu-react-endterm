import { describe, expect, it } from 'vitest'
import { mapCatalogPage, mapDetails, toParagraphs } from '@/services/anilist/mappers'
import { catalogPageSchema, detailsSchema } from '@/services/anilist/schemas'
import { rawCatalogPage, rawDetails } from '../fixtures/anilist'

describe('anilist mappers', () => {
  it('maps a catalog page and flags the 5000 cap', () => {
    const page = mapCatalogPage(catalogPageSchema.parse(rawCatalogPage))
    expect(page).toMatchObject({ page: 1, perPage: 24, hasNextPage: true, lastPage: 209, total: 5000, totalCapped: true })
    expect(page.items[0]).toMatchObject({ id: 154587, format: 'TV', status: 'FINISHED', averageScore: 90 })
    expect(page.items[0].title.display).toBe('Frieren: Beyond Journey’s End')
  })

  it('corrects lastPage when AniList over-reports it', () => {
    const raw = { Page: { pageInfo: { total: 48, currentPage: 2, lastPage: 2, hasNextPage: false, perPage: 48 }, media: [] } }
    expect(mapCatalogPage(catalogPageSchema.parse(raw)).lastPage).toBe(1)
  })

  it('falls back to romaji, tolerates nulls and unknown enums', () => {
    const item = mapCatalogPage(catalogPageSchema.parse(rawCatalogPage)).items[1]
    expect(item.title.display).toBe('Romaji Only')
    expect(item.format).toBeNull()
    expect(item.genres).toEqual([])
    expect(item.coverImage.large).toBe('')
  })

  it('maps details with studios, dates and plain-text synopsis', () => {
    const details = mapDetails(detailsSchema.parse({ Media: rawDetails }).Media!)
    expect(details.studios).toEqual(['Madhouse'])
    expect(details.startDate).toEqual({ year: 2023, month: 9, day: 29 })
    expect(details.description).toEqual(['The adventure is over but life goes on for an elf mage.', 'Frieren & friends travel again.\n(Source: Crunchyroll)'])
    expect(details.countryOfOrigin).toBe('JP')
  })

  it('converts HTML descriptions to paragraphs', () => {
    expect(toParagraphs('A &quot;b&quot; &#039;c&#039;<br><br>D')).toEqual(['A "b" \'c\'', 'D'])
    expect(toParagraphs(null)).toEqual([])
  })
})
