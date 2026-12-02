import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { ActivityList } from '@/components/profile/ActivityList'
import { DisplayNameForm } from '@/components/profile/DisplayNameForm'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useActivity } from '@/hooks/useActivity'
import { useProfile } from '@/hooks/useProfile'
import { useWatchlist } from '@/hooks/useWatchlist'

export default function ProfilePage() {
  useDocumentTitle('Profile')
  const { user, profile, rename, saving } = useProfile()
  const activity = useActivity()
  const { entries } = useWatchlist()
  if (!user) return null
  const since = profile?.createdAt ?? user.createdAt
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex items-center gap-4">
        <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-primary font-display text-2xl text-on-primary">
          {(user.displayName || user.email).slice(0, 1).toUpperCase()}
        </span>
        <div>
          <h1 className="text-3xl">{user.displayName}</h1>
          <p className="text-sm text-muted">{entries.length} titles in your list</p>
        </div>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5" aria-labelledby="account-heading">
        <h2 id="account-heading" className="text-xl">
          Account
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Email</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Member since</dt>
            <dd className="font-medium">{since ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(since) : '—'}</dd>
          </div>
        </dl>
        <DisplayNameForm key={user.displayName} initial={user.displayName} saving={saving} onSave={rename} />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5" aria-labelledby="activity-heading">
        <h2 id="activity-heading" className="text-xl">
          Recent activity
        </h2>
        {activity.error ? (
          <ErrorState error={activity.error} onRetry={activity.refetch} />
        ) : !activity.data ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          <ActivityList items={activity.data} />
        )}
      </section>
    </div>
  )
}
