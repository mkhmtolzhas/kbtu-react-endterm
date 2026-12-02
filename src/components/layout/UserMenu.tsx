import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'

export function UserMenu() {
  const { status, user, logOut, pending } = useAuth()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (status === 'loading') return <span className="h-9 w-20 animate-pulse rounded-lg bg-subtle" aria-label="Checking session" />
  if (status === 'signedOut' || !user) {
    const next = location.pathname.startsWith('/login') || location.pathname.startsWith('/signup') ? '' : `?next=${encodeURIComponent(location.pathname + location.search)}`
    return (
      <div className="flex items-center gap-1">
        <ButtonLink to={`/login${next}`} variant="ghost" size="sm">
          Log in
        </ButtonLink>
        <ButtonLink to="/signup" variant="primary" size="sm" className="hidden sm:inline-flex">
          Sign up
        </ButtonLink>
      </div>
    )
  }

  const initial = (user.displayName || user.email).slice(0, 1).toUpperCase()
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-subtle">
        <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary">
          {initial}
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{user.displayName || user.email}</span>
      </button>
      {open && (
        <div id={menuId} className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-border bg-bg p-1 shadow-card">
          <p className="truncate px-3 py-2 text-xs text-muted">Signed in as {user.email}</p>
          <Link to="/profile" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-subtle">
            Profile
          </Link>
          <Link to="/dashboard" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-subtle">
            Dashboard
          </Link>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setOpen(false)
              void logOut()
            }}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
