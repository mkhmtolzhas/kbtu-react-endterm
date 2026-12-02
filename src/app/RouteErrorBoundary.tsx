import { isRouteErrorResponse, useRouteError } from 'react-router'
import { ErrorState } from '@/components/ui/ErrorState'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { OfflineNotice } from '@/components/layout/OfflineNotice'
import { NotFoundError, OfflineError } from '@/types'

export function RouteErrorBoundary() {
  const error = useRouteError()
  if ((isRouteErrorResponse(error) && error.status === 404) || error instanceof NotFoundError) {
    return <NotFoundState title="Page not found" message="The page you’re looking for doesn’t exist." backTo="/" backLabel="Go home" />
  }
  if (error instanceof OfflineError || (error instanceof Error && /dynamically imported module|Failed to fetch/i.test(error.message))) {
    return <OfflineNotice onRetry={() => window.location.reload()} />
  }
  const normalized = error instanceof Error ? error : new Error('Unexpected error')
  return <ErrorState error={normalized} title="This page crashed" onRetry={() => window.location.reload()} className="my-10" />
}
