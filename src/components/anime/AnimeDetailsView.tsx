import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AiringStatusBadge } from './AiringStatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Countdown } from '@/components/ui/Countdown'
import { episodesLabel, formatLabel, fuzzyDateLabel, seasonLabel, statusLabel } from '@/features/anime/display'
import { formatLocalDateTime, formatNumber } from '@/features/time/localDate'
import { COUNTRY_LABELS, type AnimeDetails, type Country } from '@/types'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  )
}

export function AnimeDetailsView({ anime, actions }: { anime: AnimeDetails; actions?: ReactNode }) {
  const dates = [fuzzyDateLabel(anime.startDate), fuzzyDateLabel(anime.endDate)].filter(Boolean).join(' – ')
  const country = anime.countryOfOrigin && anime.countryOfOrigin in COUNTRY_LABELS ? COUNTRY_LABELS[anime.countryOfOrigin as Country] : anime.countryOfOrigin
  return (
    <article className="flex flex-col gap-6">
      <div className="relative -mx-4 -mt-6 h-36 overflow-hidden bg-subtle sm:mx-0 sm:mt-0 sm:h-56 sm:rounded-2xl" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
        {anime.bannerImage && <img src={anime.bannerImage} alt="" className="size-full object-cover" />}
      </div>
      <div className="flex flex-col gap-6 sm:flex-row">
        <img src={anime.coverImage.large} alt={`${anime.title.display} cover`} className="relative z-10 -mt-24 w-32 shrink-0 self-start rounded-xl border-4 border-bg shadow-card sm:-mt-28 sm:w-48" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <AiringStatusBadge status={anime.status} />
            {anime.averageScore !== null && <Badge tone="primary">{anime.averageScore}% average score</Badge>}
          </div>
          <h1 className="text-3xl leading-tight sm:text-4xl">{anime.title.display}</h1>
          <p className="text-sm text-muted">
            {[anime.title.romaji !== anime.title.display ? anime.title.romaji : null, anime.title.native].filter(Boolean).join(' · ')}
          </p>
          {anime.nextAiringEpisode && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-info/30 bg-info-soft px-4 py-3 text-sm">
              <span className="font-semibold text-info">Episode {anime.nextAiringEpisode.episode}</span>
              <span className="text-muted">{formatLocalDateTime(anime.nextAiringEpisode.airingAt)}</span>
              <Countdown target={anime.nextAiringEpisode.airingAt} prefix="in" className="font-semibold" />
            </div>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-3 lg:grid-cols-4">
        <Fact label="Format">{formatLabel(anime)}</Fact>
        <Fact label="Episodes">{episodesLabel(anime)}</Fact>
        <Fact label="Status">{statusLabel(anime.status)}</Fact>
        <Fact label="Season">{seasonLabel(anime) ?? '—'}</Fact>
        <Fact label="Aired">{dates || '—'}</Fact>
        <Fact label="Studios">{anime.studios.join(', ') || '—'}</Fact>
        <Fact label="Average score">{anime.averageScore === null ? '—' : `${anime.averageScore}%`}</Fact>
        <Fact label="Popularity">{formatNumber(anime.popularity)} users</Fact>
        <Fact label="Country">{country ?? '—'}</Fact>
      </dl>

      {anime.genres.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Genres">
          {anime.genres.map((g) => (
            <li key={g}>
              <Link to={`/catalog?genre=${encodeURIComponent(g)}`} className="rounded-full bg-subtle px-3 py-1 text-xs font-medium text-text hover:text-primary">
                {g}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-xl">Synopsis</h2>
        {anime.description.length ? anime.description.map((p, i) => <p key={i} className="max-w-3xl whitespace-pre-line leading-relaxed text-text/90">{p}</p>) : <p className="text-muted">No synopsis yet.</p>}
      </section>

      {anime.airingSchedule.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl">Upcoming episodes</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {anime.airingSchedule.slice(0, 9).map((ep) => (
              <li key={ep.episode} className="flex justify-between rounded-lg border border-border px-3 py-2 text-sm">
                <span className="font-medium">Episode {ep.episode}</span>
                <span className="text-muted">{formatLocalDateTime(ep.airingAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

