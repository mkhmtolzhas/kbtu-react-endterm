import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Link } from 'react-router'

const FEATURES = [
  ['Catalog', 'Search thousands of titles with filters for format, status, genres, season, score and country — all kept in the URL.'],
  ['Weekly schedule', 'A Monday–Sunday calendar of episodes in your own timezone, with your titles highlighted.'],
  ['Seasonal chart', 'What aired last season, what is airing now and what is coming next.'],
  ['My list', 'Track status, progress, score and notes. Guests keep a list on this device; accounts sync everywhere.'],
  ['Catch-up planner', 'Tell Nextep how much time you have and on which days — it plans every episode and tells you when you’ll be caught up.'],
  ['Dashboard & reminders', 'Statistics about your watching and release reminders for the shows you follow.'],
  ['Works offline', 'Install Nextep as an app. Pages you opened before keep working without a connection.'],
] as const

export default function AboutPage() {
  useDocumentTitle('About')
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-4xl">About Nextep</h1>
      <p className="text-lg text-muted">
        Nextep is an anime seasonal tracker and airing calendar. Instead of a “watched” diary, it focuses on keeping up with what is airing right now: when the next
        episode comes out where you live, how far behind you are, and a realistic plan to catch up.
      </p>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl">Features</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map(([title, text]) => (
            <div key={title} className="rounded-xl border border-border bg-surface p-4">
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1 text-sm text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-2xl">Data &amp; privacy</h2>
        <p className="text-muted">
          Anime information comes from the public <a className="text-primary underline" href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a> API.
          Your list, plans and activity are stored in your own account and are only readable by you — access is enforced by the database’s security rules, not just by
          the interface. Guest lists never leave your device.
        </p>
      </section>
      <p className="text-sm text-muted">
        Built as the KBTU React end-term project. <Link to="/catalog" className="text-primary underline">Start browsing</Link>.
      </p>
    </article>
  )
}
