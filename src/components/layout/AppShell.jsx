import { useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CircleUser,
  CloudOff,
  FolderOpen,
  LayoutDashboard,
  Library,
  ListTodo,
  NotebookPen,
  Settings as SettingsIcon,
  Timer,
} from 'lucide-react'
import { cx } from '../../utils/cx'
import { useOffline } from '../../hooks/useRemote.js'
import { useSettings } from '../../context/SettingsContext'
import { getActiveNavItems } from '../../config/featureRegistry'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import MobileNav from './MobileNav'
import NavigationDrawer from './NavigationDrawer'
import Container from './Container'

const NAV_ITEMS = [
  // Primary Navigation / Core Workspace
  { to: '/dashboard', labelKey: 'nav.dashboard', section: 'workspace', Icon: LayoutDashboard },
  { to: '/tasks', labelKey: 'nav.tasks', section: 'workspace', Icon: ListTodo },
  { to: '/calendar', labelKey: 'nav.calendar', section: 'workspace', Icon: CalendarDays },
  { to: '/schedule', labelKey: 'nav.schedule', section: 'workspace', Icon: CalendarRange },
  { to: '/focus', labelKey: 'nav.focus', section: 'workspace', Icon: Timer },
  // Secondary Navigation / Knowledge & Resources
  { to: '/notes', labelKey: 'nav.notes', section: 'resources', Icon: NotebookPen },
  { to: '/resources', labelKey: 'nav.resources', section: 'resources', Icon: FolderOpen },
  { to: '/library', labelKey: 'nav.library', section: 'resources', Icon: Library },
  { to: '/learning', labelKey: 'nav.learning', section: 'resources', Icon: BookOpen },
  // Account
  { to: '/profile', labelKey: 'nav.profile', section: 'account', Icon: CircleUser },
  { to: '/settings', labelKey: 'nav.settings', section: 'account', Icon: SettingsIcon },
]

// Bottom Navbar: strictly 5 core items (min 3, max 5)
const BOTTOM_NAV_ITEMS = [
  { to: '/dashboard', labelKey: 'nav.dashboard', Icon: LayoutDashboard },
  { to: '/tasks', labelKey: 'nav.tasks', Icon: ListTodo },
  { to: '/calendar', labelKey: 'nav.calendar', Icon: CalendarDays },
  { to: '/schedule', labelKey: 'nav.schedule', Icon: CalendarRange },
  { to: '/focus', labelKey: 'nav.focus', Icon: Timer },
]

const SIDEBAR_KEY = 'student-hub:sidebar-collapsed'

function readSidebarPreference() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'true'
  } catch {
    return false
  }
}

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarPreference)
  const offline = useOffline()
  const { settings, t } = useSettings()
  const mainRef = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const activeNavItems = useMemo(
    () =>
      getActiveNavItems(NAV_ITEMS, settings.enabledFeatures).map((item) => ({
        ...item,
        label: t(item.labelKey),
      })),
    [settings.enabledFeatures, t]
  )

  const bottomNavItems = useMemo(
    () =>
      getActiveNavItems(BOTTOM_NAV_ITEMS, settings.enabledFeatures).map((item) => ({
        ...item,
        label: t(item.labelKey),
      })),
    [settings.enabledFeatures, t]
  )

  const handleSidebarToggle = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next))
      } catch { /* ignore */ }
      return next
    })
  }

  return (
    <div
      className={cx(
        'min-h-screen grid grid-cols-1 grid-rows-[var(--layout-navbar-height)_1fr]',
        "[grid-template-areas:'navbar'_'main']",
        '[--active-sidebar-width:var(--layout-sidebar-width)]',
        'lg:grid-cols-[var(--layout-sidebar-width)_minmax(0,1fr)]',
        "lg:[grid-template-areas:'sidebar_navbar'_'sidebar_main']",
        'lg:[transition:grid-template-columns_150ms_var(--ease-standard)]',
        sidebarCollapsed &&
          'lg:grid-cols-[var(--layout-sidebar-width-collapsed)_minmax(0,1fr)] [--active-sidebar-width:var(--layout-sidebar-width-collapsed)]'
      )}
    >
      <a
        className="absolute -top-full start-2 z-(--z-skip-link) py-2 px-4 bg-primary text-primary-foreground rounded-md no-underline font-medium focus:top-2"
        href="#main-content"
      >
        {t('common.skipToContent')}
      </a>
      <Navbar onMenuClick={() => setMenuOpen(true)} />
      <Sidebar
        items={activeNavItems}
        collapsed={sidebarCollapsed}
        onToggle={handleSidebarToggle}
      />
      <main
        ref={mainRef}
        id="main-content"
        className="[grid-area:main] min-w-0 outline-none pt-6 md:pt-8 pb-[calc(var(--layout-mobilenav-height)+env(safe-area-inset-bottom,0px)+var(--space-4))] lg:pb-(--layout-section-gap)"
        tabIndex={-1}
      >
        <Container className="lg:mx-0! lg:max-w-none!">
          {offline && (
            <div
              role="status"
              className="mb-6 flex items-start gap-2 rounded-md border border-info/40 bg-info-soft px-4 py-3 text-body-small text-info-strong"
            >
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{t('common.offlineBanner')}</p>
            </div>
          )}
          <Outlet />
        </Container>
      </main>
      <MobileNav items={bottomNavItems} />
      <NavigationDrawer
        items={activeNavItems}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </div>
  )
}
