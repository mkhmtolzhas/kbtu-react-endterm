import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-lg" aria-label="Nextep home">
      <svg aria-hidden viewBox="0 0 32 32" className="size-8">
        <rect width="32" height="32" rx="8" fill="var(--nx-primary)" />
        <path d="M9 23V9l9 9V9m5 0v14" fill="none" stroke="var(--nx-on-primary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight text-primary">Nextep</span>
    </Link>
  )
}
