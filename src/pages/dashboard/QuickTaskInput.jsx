import { useState } from 'react'
import { Plus, ListTodo } from 'lucide-react'
import { cx } from '../../utils/cx'
import Button from '../../components/ui/Button'
import { useTasks } from '../../hooks/useTasks'
import { FIELD_CONTROL_CLASSES } from '../../components/ui/formStyles'

export default function QuickTaskInput({ className }) {
  const [title, setTitle] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { createTask } = useTasks()

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || isSubmitting) return

    setIsSubmitting(true)
    try {
      await createTask({
        title: trimmed,
        priority: 'medium',
        status: 'unstarted',
      })
      setTitle('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cx(
        'relative flex items-center gap-2 rounded-xl border border-border bg-surface p-1.5 shadow-xs transition-all focus-within:border-primary/70 focus-within:shadow-[0_0_0_3px_var(--ring-soft)]',
        className
      )}
      aria-label="Quick task creation"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center text-muted-foreground ps-1">
        <ListTodo className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>

      <input
        type="text"
        dir="auto"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Quick capture: what needs to get done? (Press Enter)"
        className={cx(
          FIELD_CONTROL_CLASSES,
          'text-start bidi-plaintext',
          'flex-1 border-0 bg-transparent py-1.5 px-1 shadow-none focus:border-0 focus:shadow-none min-w-[200px]'
        )}
        disabled={isSubmitting}
      />

      <Button
        type="submit"
        size="sm"
        disabled={!title.trim() || isSubmitting}
        className="shrink-0"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Add Task</span>
      </Button>
    </form>
  )
}
