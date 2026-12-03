import { Link } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  FolderOpen,
  Library,
  ListTodo,
  NotebookPen,
  Timer,
} from 'lucide-react'
import Button from '../../components/ui/Button'
import { useSettings } from '../../context/SettingsContext'
import { getActiveNavItems } from '../../config/featureRegistry'

const ACTIONS = [
  { to: '/tasks', labelKey: 'nav.tasks', Icon: ListTodo },
  { to: '/calendar', labelKey: 'nav.calendar', Icon: CalendarDays },
  { to: '/schedule', labelKey: 'nav.schedule', Icon: CalendarRange },
  { to: '/focus', labelKey: 'nav.focus', Icon: Timer },
  { to: '/notes', labelKey: 'nav.notes', Icon: NotebookPen },
  { to: '/resources', labelKey: 'nav.resources', Icon: FolderOpen },
  { to: '/library', labelKey: 'nav.library', Icon: Library },
  { to: '/learning', labelKey: 'nav.learning', Icon: BookOpen },
]

export default function QuickActions({ className }) {
  const { settings, t } = useSettings()
  const visibleActions = getActiveNavItems(ACTIONS, settings.enabledFeatures)

  return (
    <nav aria-label={t('nav.primaryAria')} className={className}>
      <div className="flex flex-wrap gap-3">
        {visibleActions.map(({ to, labelKey, Icon }) => (
          <Button key={to} as={Link} to={to} variant="secondary">
            <Icon className="h-(--icon-md) w-(--icon-md)" aria-hidden="true" />
            {t(labelKey)}
          </Button>
        ))}
      </div>
    </nav>
  )
}
