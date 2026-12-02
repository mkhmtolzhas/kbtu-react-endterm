import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { CatchUpSummary } from '@/components/planner/CatchUpSummary'
import { PlanCalendar } from '@/components/planner/PlanCalendar'
import { PlannerSettingsForm } from '@/components/planner/PlannerSettingsForm'
import { PriorityList } from '@/components/planner/PriorityList'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { PageSpinner } from '@/components/ui/PageSpinner'
import { toLocalDateKey } from '@/features/time/localDate'
import { useCatchUpPlan } from '@/hooks/useCatchUpPlan'

export default function CatchUpPlannerPage() {
  useDocumentTitle('Catch-up planner')
  const plan = useCatchUpPlan()

  if (plan.error && !plan.result) return <ErrorState error={plan.error} onRetry={plan.retry} />
  if (plan.loading || !plan.result) return <PageSpinner label="Building your plan" />

  if (plan.stats.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-3xl">Catch-up planner</h1>
        <EmptyState title="Nothing to plan yet" action={<ButtonLink to="/schedule" variant="primary">See this week’s schedule</ButtonLink>}>
          Mark titles as “Watching” in your list and the planner will work out when you’ll be caught up.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Catch-up planner</h1>
          <p className="text-sm text-muted">
            {plan.saved?.savedAt ? `Saved ${new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(plan.saved.savedAt)}` : 'Not saved yet'}
            {plan.unsaved && ' · unsaved changes'}
          </p>
        </div>
        <Button onClick={() => void plan.save()} loading={plan.saving} disabled={!plan.unsaved && plan.saved !== null}>
          Save plan
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_1fr]">
        <aside className="flex flex-col gap-4">
          <PlannerSettingsForm key={`${plan.settings.dailyMinutes}-${plan.settings.weekdays.join()}`} settings={plan.settings} onApply={plan.setSettings} />
          <PriorityList items={plan.stats.map((s) => ({ animeId: s.entry.animeId, title: s.entry.snapshot.title, behind: s.behind }))} onMove={plan.reorder} />
        </aside>
        <div className="flex min-w-0 flex-col gap-6">
          <CatchUpSummary rows={plan.stats} result={plan.result} weekdays={plan.settings.weekdays.length} />
          <PlanCalendar days={plan.result.days} todayKey={toLocalDateKey(plan.today)} entries={plan.byId} onMarkWatched={plan.markWatched} />
        </div>
      </div>
    </div>
  )
}
