import { useState } from 'react'
import { Plus, Sparkles, Folder } from 'lucide-react'
import { cx } from '../../utils/cx'
import Button from '../../components/ui/Button'
import { useTasks } from '../../hooks/useTasks'
import { useLearning } from '../../hooks/useLearning'
import { FIELD_CONTROL_CLASSES } from '../../components/ui/formStyles'

export default function QuickTaskInput({ className }) {
  const [title, setTitle] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { createTask } = useTasks()
  const { learning } = useLearning()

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
        category: selectedCategory.trim() || undefined,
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
        'relative flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl border border-border bg-surface p-1.5 shadow-xs transition-all focus-within:border-primary/70 focus-within:shadow-[0_0_0_3px_var(--ring-soft)]',
        className
      )}
      aria-label="Quick task creation"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center text-muted-foreground pl-1">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Quick capture: what needs to get done? (Press Enter)"
        className={cx(
          FIELD_CONTROL_CLASSES,
          'flex-1 border-0 bg-transparent py-1.5 px-1 shadow-none focus:border-0 focus:shadow-none min-w-[200px]'
        )}
        disabled={isSubmitting}
      />

      {/* Optional Learning Space connection chip */}
      {learning && learning.length > 0 && (
        <div className="flex items-center gap-1 shrink-0 px-1">
          <Folder className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-caption text-foreground bg-surface-muted hover:bg-surface border border-border/80 rounded-lg px-2 py-1 max-w-[130px] truncate cursor-pointer focus:outline-none focus:border-primary font-medium"
            title="Link to Learning Space (optional)"
            aria-label="Link to Learning Space"
          >
            <option value="">General</option>
            {learning.map((l) => (
              <option key={l.id} value={l.title}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
      )}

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
