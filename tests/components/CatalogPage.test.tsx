import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CatalogPage from '@/pages/CatalogPage'
import { catalogService } from '@/services/anilist/catalogService'
import type { CatalogPageResult, Result } from '@/types'
import { anime, page, renderRoute } from '../helpers'

vi.mock('@/services/anilist/catalogService', () => ({ catalogService: { search: vi.fn(), getDetails: vi.fn() } }))

const search = vi.mocked(catalogService.search)
const routes = [{ path: '/catalog', element: <CatalogPage /> }]

describe('CatalogPage', () => {
  beforeEach(() => {
    search.mockReset()
    search.mockResolvedValue(page([anime(1)]))
  })

  it('restores controls from the URL and searches once with the mapped query', async () => {
    renderRoute(routes, '/catalog?status=RELEASING&genre=Action&sort=-score')
    expect(await screen.findByText('Anime 1')).toBeTruthy()
    expect((screen.getByLabelText('Airing status') as HTMLSelectElement).value).toBe('RELEASING')
    expect(screen.getByRole('button', { name: 'Action' }).getAttribute('aria-pressed')).toBe('true')
    expect((screen.getByLabelText('Sort by') as HTMLSelectElement).value).toBe('-score')
    expect(search).toHaveBeenCalledTimes(1)
    expect(search.mock.calls[0][0]).toMatchObject({ status: 'RELEASING', genres: ['Action'], sort: '-score', page: 1 })
  })

  it('writes filter changes to the URL and resets the page', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute(routes, '/catalog?page=3')
    await screen.findByText('Anime 1')
    await user.selectOptions(screen.getByLabelText('Season'), 'FALL')
    await waitFor(() => expect(router.state.location.search).toBe('?season=FALL'))
  })

  it('resets every filter and the search', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute(routes, '/catalog?q=abc&format=TV&country=JP')
    await screen.findByText('Anime 1')
    await user.click(screen.getAllByRole('button', { name: 'Reset filters' })[0])
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect((screen.getByLabelText('Search titles') as HTMLInputElement).value).toBe('')
  })

  it('never renders a slower response for older settings', async () => {
    const resolvers: ((value: Result<CatalogPageResult>) => void)[] = []
    search.mockImplementation(() => new Promise((resolve) => { resolvers.push(resolve) }))
    const user = userEvent.setup()
    renderRoute(routes, '/catalog')
    await waitFor(() => expect(resolvers).toHaveLength(1))
    await user.selectOptions(screen.getByLabelText('Country'), 'KR')
    await waitFor(() => expect(resolvers).toHaveLength(2))
    await act(async () => resolvers[1](page([anime(2, { title: { romaji: 'Newer', english: null, native: null, display: 'Newer' } })])))
    await act(async () => resolvers[0](page([anime(3, { title: { romaji: 'Older', english: null, native: null, display: 'Older' } })])))
    expect(screen.getByText('Newer')).toBeTruthy()
    expect(screen.queryByText('Older')).toBeNull()
  })
})
