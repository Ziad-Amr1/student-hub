import { useMemo } from 'react'
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import ScrollToTop from './components/layout/ScrollToTop'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import Calendar from './pages/Calendar'
import Schedule from './pages/Schedule'
import Focus from './pages/Focus'
import Notes from './pages/Notes'
import Resources from './pages/Resources'
import Library from './pages/Library'
import Learning from './pages/Learning'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

function RootLayout() {
  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  )
}

export const appRoutes = [
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      {
        element: <AppShell />,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/tasks', element: <Tasks /> },
          { path: '/calendar', element: <Calendar /> },
          { path: '/schedule', element: <Schedule /> },
          { path: '/focus', element: <Focus /> },
          { path: '/notes', element: <Notes /> },
          { path: '/resources', element: <Resources /> },
          { path: '/library', element: <Library /> },
          { path: '/learning', element: <Learning /> },
          { path: '/profile', element: <Profile /> },
          { path: '/settings', element: <Settings /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]

export function createAppRouter(basename = import.meta.env.BASE_URL) {
  return createBrowserRouter(appRoutes, { basename })
}

export default function App() {
  const router = useMemo(() => createAppRouter(), [])
  return <RouterProvider router={router} />
}
