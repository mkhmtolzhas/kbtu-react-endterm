import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Breakdown } from '@/components/dashboard/Breakdown'
import { StatTile } from '@/components/dashboard/StatTile'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { PageSpinner } from '@/components/ui/PageSpinner'
import { useAuth } from '@/hooks/useAuth'
import { useDashboardStats } from '@/hooks/useDashboardStats'

export default function DashboardPage() {
  useDocumentTitle('Dashboard')
  const { user } = useAuth()
  const dashboard = useDashboardStats()

  if (dashboard.error) return <ErrorState error={dashboard.error} onRetry={() => window.location.reload()} />
  if (dashboard.loading) return <PageSpinner label="Loading your stats" />

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl">Dashboard</h1>
        <p className="text-sm text-muted">Hi {user?.displayName}. Click any number or bar to see the titles behind it.</p>
      </header>
      {dashboard.empty ? (
        <EmptyState title="No stats yet" action={<ButtonLink to="/catalog" variant="primary">Browse the catalog</ButtonLink>}>
          Add a few titles to your list and your statistics will show up here.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {dashboard.stats.map((s) => (
              <StatTile key={s.id} label={s.label} value={s.value} unit={s.unit} href={s.href} />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Breakdown title="By status" segments={dashboard.byStatus} />
            <Breakdown title="By genre" segments={dashboard.byGenre} />
            <Breakdown title="By format" segments={dashboard.byFormat} />
          </div>
        </>
      )}
    </div>
  )
}
