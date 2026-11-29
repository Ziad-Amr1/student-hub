import { Link } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  FolderOpen,
  GraduationCap,
  Library,
  ListTodo,
  NotebookPen,
  Timer,
  Wallet,
} from 'lucide-react'
import Button from '../../components/ui/Button'

const ACTIONS = [
  { to: '/tasks', label: 'Tasks', Icon: ListTodo },
  { to: '/calendar', label: 'Calendar', Icon: CalendarDays },
  { to: '/schedule', label: 'Schedule', Icon: CalendarRange },
  { to: '/focus', label: 'Focus', Icon: Timer },
  { to: '/grades', label: 'Grades', Icon: GraduationCap },
  { to: '/habits', label: 'Habits', Icon: CheckSquare },
  { to: '/finances', label: 'Finances', Icon: Wallet },
  { to: '/notes', label: 'Notes', Icon: NotebookPen },
  { to: '/resources', label: 'Resources', Icon: FolderOpen },
  { to: '/library', label: 'Library', Icon: Library },
  { to: '/learning', label: 'Learning', Icon: BookOpen },
]

export default function QuickActions({ className }) {
  return (
    <nav aria-label="Quick actions" className={className}>
      <div className="flex flex-wrap gap-3">
        {ACTIONS.map(({ to, label, Icon }) => (
          <Button key={to} as={Link} to={to} variant="secondary">
            <Icon className="h-(--icon-md) w-(--icon-md)" aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>
    </nav>
  )
}
