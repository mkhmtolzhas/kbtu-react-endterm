import { Navigate, Outlet, useSearchParams } from 'react-router'
import { PageSpinner } from '@/components/ui/PageSpinner'
import { safeNext } from '@/features/auth/validation'
import { useAuth } from '@/hooks/useAuth'

export function AuthLayout() {
  const { status } = useAuth()
  const [params] = useSearchParams()
  if (status === 'loading') return <PageSpinner label="Checking your session" />
  if (status === 'signedIn') return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
