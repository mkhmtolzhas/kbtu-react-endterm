import { Suspense } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { Header } from '@/components/layout/Header'
import { UserMenu } from '@/components/layout/UserMenu'
import { OfflineIndicator } from '@/components/layout/OfflineIndicator'
import { UpdatePrompt } from '@/components/layout/UpdatePrompt'
import { ReminderRunner } from '@/components/layout/ReminderRunner'
import { PageSpinner } from '@/components/ui/PageSpinner'
import { Toaster } from '@/components/ui/Toaster'
import { MergeGuestDialog } from '@/components/watchlist/MergeGuestDialog'

export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
        Skip to content
      </a>
      <Header userSlot={<UserMenu />} />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-16">
        <Suspense fallback={<PageSpinner />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted">
        Anime data from <a className="underline" href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a>. Nextep is a KBTU React end-term project.
      </footer>
      <ReminderRunner />
      <OfflineIndicator />
      <MergeGuestDialog />
      <UpdatePrompt />
      <Toaster />
      <ScrollRestoration />
    </div>
  )
}
