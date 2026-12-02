import { lazy } from 'react'
import { Navigate, createBrowserRouter, type RouteObject } from 'react-router'
import { currentSeason, seasonPath } from '@/features/schedule/season'
import { RootLayout } from './layouts/RootLayout'
import { RouteErrorBoundary } from './RouteErrorBoundary'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import CatalogPage from '@/pages/CatalogPage'
import MyListPage from '@/pages/MyListPage'
import LoginPage from '@/pages/LoginPage'
import SignupPage from '@/pages/SignupPage'
import OfflinePage from '@/pages/OfflinePage'
import { AuthLayout } from './layouts/AuthLayout'
import { ProtectedLayout } from './layouts/ProtectedLayout'

const AnimeDetailsPage = lazy(() => import('@/pages/AnimeDetailsPage'))
const CatchUpPlannerPage = lazy(() => import('@/pages/CatchUpPlannerPage'))
const WeeklySchedulePage = lazy(() => import('@/pages/WeeklySchedulePage'))
const SeasonalChartPage = lazy(() => import('@/pages/SeasonalChartPage'))
const AboutPage = lazy(() => import('@/pages/AboutPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))

function CurrentSeasonRedirect() {
  return <Navigate to={seasonPath(currentSeason())} replace />
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        errorElement: <RouteErrorBoundary />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'catalog', element: <CatalogPage /> },
          { path: 'anime/:id', element: <AnimeDetailsPage /> },
          { path: 'my-list', element: <MyListPage /> },
          { path: 'schedule', element: <WeeklySchedulePage /> },
          { path: 'seasons', element: <CurrentSeasonRedirect /> },
          { path: 'seasons/:year/:season', element: <SeasonalChartPage /> },
          { path: 'about', element: <AboutPage /> },
          { path: 'offline', element: <OfflinePage /> },
          {
            element: <AuthLayout />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'signup', element: <SignupPage /> },
            ],
          },
          {
            element: <ProtectedLayout />,
            children: [
              { path: 'planner', element: <CatchUpPlannerPage /> },
              { path: 'dashboard', element: <DashboardPage /> },
              { path: 'profile', element: <ProfilePage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
