import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ListTodo } from 'lucide-react'
import { cx } from '../../utils/cx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import { useTasks } from '../../hooks/useTasks'
import TaskDetailsDialog from './TaskDetailsDialog'

const RECENT_COUNT = 5

const PRIORITY_BADGE_VARIANTS = {
  high: 'danger',
  medium: 'info',
  low: 'outline',
}

export default function RecentTasks({ className }) {
  const { tasks, updateTask } = useTasks()
  const navigate = useNavigate()
  const [detailsTask, setDetailsTask] = useState(null)
  const recentTasks = [...tasks]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, RECENT_COUNT)

  return (
    <Card className={className} aria-label="Recent tasks">
      <CardHeader>
        <CardTitle>Recent tasks</CardTitle>
        <CardDescription>Your latest five tasks, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        {recentTasks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <ListTodo className="w-(--icon-md) h-(--icon-md) text-muted-foreground" aria-hidden="true" />
            <p className="m-0 text-body-small text-muted-foreground">
              No tasks yet — add your first one on the Tasks page.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {recentTasks.map((task) => {
              const isDone = task.status === 'done'
              return (
                <li key={task.id} className="group flex items-center gap-2 py-1">
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation()
                      const nextStatus = isDone ? 'unstarted' : 'done'
                      await updateTask(task.id, { status: nextStatus })
                    }}
                    aria-label={isDone ? `Mark "${task.title}" as incomplete` : `Mark "${task.title}" as complete`}
                    title={isDone ? 'Mark incomplete' : '1-click mark complete'}
                    className={cx(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer',
                      isDone
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-border text-transparent hover:border-emerald-500 hover:text-emerald-500/30'
                    )}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailsTask(task)}
                    aria-label={`View details for "${task.title}"`}
                    className={cx(
                      '-mx-1 flex flex-1 min-w-0 items-center justify-between gap-3 rounded-md px-1 py-2 text-start cursor-pointer transition-colors',
                      'hover:bg-surface-muted',
                      'focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--ring-soft)]'
                    )}
                  >
                    <span
                      dir="auto"
                      className={cx(
                        'min-w-0 flex-1 truncate text-body-small font-medium',
                        isDone && 'text-muted-foreground line-through opacity-70'
                      )}
                    >
                      {task.title}
                    </span>
                    <Badge variant={PRIORITY_BADGE_VARIANTS[task.priority] ?? 'outline'}>
                      {task.priority}
                    </Badge>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
      {detailsTask && (
        <TaskDetailsDialog
          task={detailsTask}
          onClose={() => setDetailsTask(null)}
          onEdit={() => {
            setDetailsTask(null)
            navigate(`/tasks?edit=${detailsTask.id}`)
          }}
        />
      )}
    </Card>
  )
}