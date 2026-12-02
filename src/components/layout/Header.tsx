import { useState, type ReactNode } from 'react'
import { Logo } from './Logo'
import { NavBar } from './NavBar'
import { ThemeToggle } from './ThemeToggle'

export function Header({ userSlot, statusSlot }: { userSlot?: ReactNode; statusSlot?: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Logo />
        <nav aria-label="Main" className="ml-4 hidden lg:block">
          <NavBar />
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {statusSlot}
          <ThemeToggle />
          {userSlot}
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-subtle lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-border px-4 py-3 lg:hidden">
          <NavBar vertical onNavigate={() => setMenuOpen(false)} />
        </nav>
      )}
    </header>
  )
}
