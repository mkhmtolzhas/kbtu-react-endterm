import { useCallback, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import {
  DEFAULT_CATALOG_QUERY,
  canonicalCatalogSearch,
  parseCatalogParams,
  toCatalogSearchParams,
  withCatalogPatch,
  type CatalogQuery,
} from '@/services/anilist/catalogParams'

/** Catalog state read from and written to the URL (single source of truth). */
export function useCatalogParams() {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.toString()
  const query = useMemo(() => parseCatalogParams(new URLSearchParams(raw)), [raw])

  useEffect(() => {
    const canonical = canonicalCatalogSearch(new URLSearchParams(raw))
    if (canonical !== raw) setSearchParams(new URLSearchParams(canonical), { replace: true })
  }, [raw, setSearchParams])

  const update = useCallback(
    (patch: Partial<CatalogQuery>, options: { replace?: boolean } = {}) => {
      setSearchParams((current) => toCatalogSearchParams(withCatalogPatch(parseCatalogParams(current), patch)), { replace: options.replace })
    },
    [setSearchParams],
  )

  const reset = useCallback(() => {
    setSearchParams((current) => toCatalogSearchParams({ ...DEFAULT_CATALOG_QUERY, sort: parseCatalogParams(current).sort, perPage: parseCatalogParams(current).perPage }))
  }, [setSearchParams])

  return { query, update, reset }
}
