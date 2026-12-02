import { Suspense } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { PageSpinner } from '@/components/ui/PageSpinner'
import { useAuth } from '@/hooks/useAuth'

export function ProtectedLayout() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <PageSpinner label="Checking your session" />
  if (status === 'signedOut') {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace state={{ from: location.pathname }} />
  }
  return (
    <Suspense fallback={<PageSpinner />}>
      <Outlet />
    </Suspense>
  )
}
