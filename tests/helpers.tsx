import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { AppProviders } from '@/app/providers'
import type { AnimeSummary, CatalogPageResult, Result } from '@/types'

export function renderRoute(routes: RouteObject[], url: string) {
  const router = createMemoryRouter(routes, { initialEntries: [url] })
  const view = render(<AppProviders><RouterProvider router={router} /></AppProviders>)
  return { router, ...view }
}

export function renderWithRouter(element: ReactElement, path = '/', url = '/') {
  return renderRoute([{ path, element }], url)
}

export function anime(id: number, overrides: Partial<AnimeSummary> = {}): AnimeSummary {
  return {
    id,
    title: { romaji: `Anime ${id}`, english: null, native: null, display: `Anime ${id}` },
    coverImage: { large: '', color: null },
    format: 'TV',
    status: 'RELEASING',
    episodes: 12,
    duration: 24,
    season: 'FALL',
    seasonYear: 2026,
    averageScore: 80,
    popularity: 1000,
    genres: ['Action'],
    nextAiringEpisode: null,
    ...overrides,
  }
}

export function page(items: AnimeSummary[], overrides: Partial<CatalogPageResult> = {}): Result<CatalogPageResult> {
  return {
    data: { items, page: 1, perPage: 24, hasNextPage: false, lastPage: 1, total: items.length, totalCapped: false, ...overrides },
    stale: false,
    savedAt: 0,
  }
}
