import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimeGrid, AnimeGridSkeleton } from '@/components/anime/AnimeGrid'
import { AiringSlotCard } from '@/components/schedule/AiringSlotCard'
import { AddToListButton } from '@/components/watchlist/AddToListButton'
import { UpcomingReleases } from '@/components/watchlist/UpcomingReleases'
import { ButtonLink } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StaleBadge } from '@/components/ui/StaleBadge'
import { currentSeason, seasonPath } from '@/features/schedule/season'
import { formatLocalDate, fromLocalDateKey, toLocalDateKey } from '@/features/time/localDate'
import { useWeeklySchedule } from '@/hooks/useSchedule'
import { useTrendingThisSeason } from '@/hooks/useSeason'
import { useWatchlist } from '@/hooks/useWatchlist'
import { SEASON_LABELS } from '@/types'

export default function HomePage() {
  useDocumentTitle(null)
  const [now] = useState(() => new Date())
  const [season] = useState(() => currentSeason(now))
  const todayKey = toLocalDateKey(now)
  const schedule = useWeeklySchedule(0)
  const trending = useTrendingThisSeason(season)
  const { byId, mode, entries } = useWatchlist()

  const today = useMemo(() => schedule.byDay?.get(todayKey) ?? [], [schedule.byDay, todayKey])
  const mineToday = today.filter((s) => byId.has(s.anime.id))
  const shownToday = (mineToday.length ? [...mineToday, ...today.filter((s) => !byId.has(s.anime.id))] : today).slice(0, 8)

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4 rounded-3xl border border-border bg-hero px-6 py-10 text-on-hero sm:px-10">
        <p className="text-sm font-medium uppercase tracking-widest opacity-80">{formatLocalDate(now, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="max-w-2xl text-4xl leading-tight text-on-hero sm:text-5xl">Never lose track of what airs next.</h1>
        <p className="max-w-xl opacity-90">Your weekly schedule in your own timezone, live countdowns to the next episode, and a plan to catch up on everything you’re behind on.</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/schedule" variant="primary" className="!bg-on-hero !text-hero hover:opacity-90">
            This week’s schedule
          </ButtonLink>
          <ButtonLink to="/planner" variant="ghost" className="!text-on-hero ring-1 ring-on-hero/50 hover:!bg-on-hero/10">
            Plan my catch-up
          </ButtonLink>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="today-heading">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="today-heading" className="text-2xl">
              Airing today
            </h2>
            <StaleBadge stale={schedule.stale} savedAt={schedule.savedAt} />
          </div>
          <Link to="/schedule" className="text-sm font-medium text-primary underline">
            Full schedule
          </Link>
        </div>
        {schedule.error && !schedule.data ? (
          <ErrorState error={schedule.error} onRetry={schedule.refetch} inline />
        ) : !schedule.byDay ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : shownToday.length === 0 ? (
          <p className="text-muted">No episodes scheduled for today.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {shownToday.map((slot) => (
              <li key={slot.id}>
                <AiringSlotCard slot={slot} listStatus={byId.get(slot.anime.id)?.status} past={slot.airingAt < now.getTime() / 1000} />
              </li>
            ))}
          </ul>
        )}
        {schedule.byDay && (
          <ol className="grid grid-cols-7 gap-1 text-center" aria-label="Episodes airing each day this week">
            {schedule.window.days.map((day) => {
              const isToday = day === todayKey
              const count = schedule.byDay?.get(day)?.length ?? 0
              const date = fromLocalDateKey(day)
              return (
                <li key={day}>
                  <Link
                    to="/schedule"
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={`${formatLocalDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${count} episode${count === 1 ? '' : 's'}${isToday ? ' (today)' : ''}`}
                    className={`flex h-full flex-col items-center gap-0.5 rounded-lg px-0.5 py-2 text-xs ${isToday ? 'bg-primary text-on-primary' : 'bg-subtle text-muted hover:text-text'}`}
                  >
                    <span className="font-semibold">
                      {formatLocalDate(date, { weekday: 'short' })} <span className="hidden sm:inline">{date.getDate()}</span>
                    </span>
                    <span className="font-semibold sm:hidden">{date.getDate()}</span>
                    <span className="whitespace-nowrap text-[10px] tabular-nums opacity-90 sm:text-xs">{count} eps</span>
                    <span className={`text-[10px] font-medium uppercase tracking-wide ${isToday ? '' : 'invisible'}`}>Today</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {mode === 'account' && entries.some((e) => e.reminder) && <UpcomingReleases />}

      <section className="flex flex-col gap-3" aria-labelledby="trending-heading">
        <div className="flex items-end justify-between gap-3">
          <h2 id="trending-heading" className="text-2xl">
            Trending this season
          </h2>
          <Link to={seasonPath(season)} className="text-sm font-medium text-primary underline">
            {SEASON_LABELS[season.season]} {season.year} chart
          </Link>
        </div>
        {trending.error ? (
          <ErrorState error={trending.error} onRetry={trending.refetch} inline />
        ) : !trending.data ? (
          <AnimeGridSkeleton count={6} />
        ) : (
          <AnimeGrid items={trending.data.items} renderAction={(anime) => <AddToListButton anime={anime} compact />} />
        )}
      </section>
    </div>
  )
}
