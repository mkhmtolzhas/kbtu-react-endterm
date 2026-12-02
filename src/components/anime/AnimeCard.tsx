import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { episodeCountLabel, formatLabel, seasonLabel } from '@/features/anime/display'
import { formatLocalDateTime } from '@/features/time/localDate'
import type { AnimeSummary } from '@/types'
import { AiringStatusBadge } from './AiringStatusBadge'

function nextLine(anime: AnimeSummary): { text: string; tone: string } {
  const next = anime.nextAiringEpisode
  if (next) return { text: `Ep ${next.episode} · ${formatLocalDateTime(next.airingAt)}`, tone: 'text-info' }
  if (anime.status === 'NOT_YET_RELEASED') return { text: 'Air date TBA', tone: 'text-muted' }
  return { text: seasonLabel(anime) ?? '\u00a0', tone: 'text-muted' }
}

export function AnimeCard({ anime, action, badge }: { anime: AnimeSummary; action?: ReactNode; badge?: ReactNode }) {
  const line = nextLine(anime)
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      <Link to={`/anime/${anime.id}`} className="relative block aspect-[2/3] shrink-0 overflow-hidden" style={{ backgroundColor: anime.coverImage.color ?? 'var(--nx-subtle)' }}>
        {anime.coverImage.large && (
          <img src={anime.coverImage.large} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        )}
        {anime.averageScore !== null && (
          <span className="absolute right-2 top-2 rounded-md bg-bg/90 px-1.5 py-0.5 text-xs font-semibold text-text tabular-nums">{anime.averageScore}%</span>
        )}
        {badge && <span className="absolute left-2 top-2">{badge}</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 min-h-[2lh] font-sans text-sm font-semibold leading-snug">
          <Link to={`/anime/${anime.id}`} className="hover:text-primary">
            {anime.title.display}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
          <span>
            {formatLabel(anime)} · {episodeCountLabel(anime)}
          </span>
          <AiringStatusBadge status={anime.status} />
        </div>
        <p className={`truncate text-xs ${line.tone}`}>{line.text}</p>
        {action && <div className="mt-auto pt-2">{action}</div>}
      </div>
    </article>
  )
}
