import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import { cx } from '../../utils/cx'
import { useSettings } from '../../context/SettingsContext'
import Separator from '../ui/Separator'

const SECTIONS = [
  { id: 'workspace', labelKey: 'nav.sections.workspace' },
  { id: 'resources', labelKey: 'nav.sections.resources' },
  { id: 'account', labelKey: 'nav.sections.account' },
]

const LINK_CLASSES =
  "relative flex items-center gap-3 p-2 rounded-md no-underline before:content-[''] before:absolute before:start-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-4 before:rounded-full"
const ACTIVE_LINK_CLASSES =
  'text-sidebar-accent-foreground bg-sidebar-accent font-semibold before:bg-sidebar-ring'
const INACTIVE_LINK_CLASSES =
  'font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-surface-muted'

export default function NavigationDrawer({ items, open, onClose }) {
  const dialogRef = useRef(null)
  const { resolvedDir, t } = useSettings()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      dir={resolvedDir}
      className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-dvh w-(--layout-sidebar-width) max-w-[calc(100vw_-_var(--space-16))] pt-6 px-3 pb-[calc(var(--space-4)+env(safe-area-inset-bottom,0px))] border-0 border-s border-sidebar-border bg-sidebar text-sidebar-foreground overflow-y-auto overscroll-contain backdrop:bg-scrim"
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <header className="flex items-center justify-between gap-2 mb-6">
        <h2 id="drawer-title" className="text-(--font-size-h4)">
          {t('nav.menuTitle')}
        </h2>
        <button
          type="button"
          aria-label={t('nav.closeMenu')}
          onClick={onClose}
          className="inline-flex items-center justify-center w-10 h-10 border-none rounded-md bg-transparent text-sidebar-foreground cursor-pointer hover:bg-surface-muted"
        >
          <X aria-hidden="true" className="w-(--icon-lg) h-(--icon-lg)" />
        </button>
      </header>
      <nav aria-label={t('nav.mobileAria')}>
        {SECTIONS.map((section, index) => {
          const sectionItems = items.filter((item) => item.section === section.id)
          if (sectionItems.length === 0) return null
          return (
            <div key={section.id}>
              {index > 0 && <Separator className="my-4" />}
              <p className="m-0 mb-2 px-2 text-muted-foreground text-(--font-size-caption) font-normal uppercase">
                {t(section.labelKey)}
              </p>
              <ul>
                {sectionItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cx(LINK_CLASSES, isActive ? ACTIVE_LINK_CLASSES : INACTIVE_LINK_CLASSES)
                      }
                    >
                      <item.Icon
                        aria-hidden="true"
                        className="w-(--icon-md) h-(--icon-md) shrink-0"
                      />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>
    </dialog>
  )
}
