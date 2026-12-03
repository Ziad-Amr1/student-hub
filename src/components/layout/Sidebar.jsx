import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cx } from '../../utils/cx'
import { useSettings } from '../../context/SettingsContext'
import Separator from '../ui/Separator'
import { Tooltip, TooltipTrigger, TooltipContent } from '../ui/Tooltip'

const SECTIONS = [
  { id: 'workspace', labelKey: 'nav.sections.workspace' },
  { id: 'resources', labelKey: 'nav.sections.resources' },
  { id: 'account', labelKey: 'nav.sections.account' },
]

const LINK_CLASSES =
  "relative flex items-center gap-3 p-2 rounded-md no-underline whitespace-nowrap before:content-[''] before:absolute before:start-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-4 before:rounded-full"
const ACTIVE_LINK_CLASSES =
  'text-sidebar-accent-foreground bg-sidebar-accent font-semibold before:bg-sidebar-ring'
const INACTIVE_LINK_CLASSES =
  'font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-surface-muted'

export default function Sidebar({ items, collapsed = false, onToggle }) {
  const { resolvedDir, t } = useSettings()
  const tooltipSide = resolvedDir === 'rtl' ? 'left' : 'right'

  return (
    <aside
      className={cx(
        '[grid-area:sidebar] hidden lg:flex flex-col sticky top-0 h-screen',
        'w-(--layout-sidebar-width) pt-6 px-3 pb-4 bg-sidebar text-sidebar-foreground border-e border-sidebar-border',
        'overflow-y-auto overflow-x-hidden',
        'lg:[transition:width_150ms_var(--ease-standard)]',
        collapsed && 'w-(--layout-sidebar-width-collapsed)'
      )}
    >
      <nav className="flex-1" aria-label={t('nav.primaryAria')}>
        {SECTIONS.map((section, index) => {
          const sectionItems = items.filter((item) => item.section === section.id)
          if (sectionItems.length === 0) return null
          return (
            <div key={section.id}>
              {index > 0 && <Separator className="my-4" />}
              <p
                className={cx(
                  'm-0 mb-2 px-2 text-muted-foreground text-(--font-size-caption) font-normal uppercase whitespace-nowrap',
                  collapsed && 'hidden'
                )}
              >
                {t(section.labelKey)}
              </p>
              <ul className={cx(collapsed && 'space-y-2')}>
                {sectionItems.map((item) => {
                  const link = (
                    <NavLink
                      to={item.to}
                      aria-label={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cx(
                          LINK_CLASSES,
                          isActive ? ACTIVE_LINK_CLASSES : INACTIVE_LINK_CLASSES,
                          collapsed && 'justify-center'
                        )
                      }
                    >
                      <item.Icon
                        aria-hidden="true"
                        className="w-(--icon-md) h-(--icon-md) shrink-0"
                      />
                      <span className={cx(collapsed && 'hidden')}>{item.label}</span>
                    </NavLink>
                  )
                  return (
                    <li key={item.to}>
                      {collapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="block">{link}</span>
                          </TooltipTrigger>
                          <TooltipContent side={tooltipSide}>{item.label}</TooltipContent>
                        </Tooltip>
                      ) : (
                        link
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={t('nav.expandSidebar')}
              onClick={onToggle}
              className={cx(
                'flex items-center gap-3 w-full min-h-10 p-2 border-none rounded-md bg-transparent text-muted-foreground text-(--font-size-small) font-medium text-start whitespace-nowrap cursor-pointer hover:text-sidebar-foreground hover:bg-surface-muted',
                collapsed && 'justify-center'
              )}
            >
              <PanelLeftOpen aria-hidden="true" className="w-(--icon-md) h-(--icon-md) shrink-0 rtl:scale-x-[-1]" />
              <span className="hidden">{t('nav.collapseSidebar')}</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side={tooltipSide}>{t('nav.expandSidebar')}</TooltipContent>
        </Tooltip>
      ) : (
        <button
          type="button"
          aria-label={t('nav.collapseSidebar')}
          onClick={onToggle}
          className="flex items-center gap-3 w-full min-h-10 p-2 border-none rounded-md bg-transparent text-muted-foreground text-(--font-size-small) font-medium text-start whitespace-nowrap cursor-pointer hover:text-sidebar-foreground hover:bg-surface-muted"
        >
          <PanelLeftClose aria-hidden="true" className="w-(--icon-md) h-(--icon-md) shrink-0 rtl:scale-x-[-1]" />
          <span>{t('nav.collapseSidebar')}</span>
        </button>
      )}
    </aside>
  )
}
