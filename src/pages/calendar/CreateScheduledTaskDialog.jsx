import { useState, useEffect } from 'react'
import FormDialog from '../../components/ui/FormDialog'
import Input from '../../components/ui/Input'
import Textarea from '../../components/ui/Textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/Select'
import { useLearning } from '../../hooks/useLearning'

export default function CreateScheduledTaskDialog({
  open,
  onClose,
  initialDateKey,
  onCreateTask,
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [dueDate, setDueDate] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  const { learning } = useLearning()

  useEffect(() => {
    if (open) {
      setTitle('')
      setDescription('')
      setPriority('medium')
      setDueDate(initialDateKey || '')
      setCategory('')
      setError('')
    }
  }, [open, initialDateKey])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Task title is required')
      return
    }

    try {
      await onCreateTask({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        status: 'unstarted',
        dueDate: dueDate || undefined,
        category: category.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to create task')
    }
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      title="Schedule New Task"
      submitLabel="Create Task"
    >
      <div className="flex flex-col gap-4">
        {error && (
          <p className="text-caption font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
            {error}
          </p>
        )}

        <div>
          <label className="block text-caption font-semibold text-foreground mb-1">
            Task Title *
          </label>
          <Input
            type="text"
            placeholder="e.g. Complete Chemistry assignment 3"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="block text-caption font-semibold text-foreground mb-1">
            Scheduled Due Date
          </label>
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-caption font-semibold text-foreground mb-1">
              Priority
            </label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-caption font-semibold text-foreground mb-1">
              Learning Space
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-surface text-body-small text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">(None / General)</option>
              {learning?.map((l) => (
                <option key={l.id} value={l.title}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-caption font-semibold text-foreground mb-1">
            Notes / Details
          </label>
          <Textarea
            rows={2}
            placeholder="Optional context, links, or instructions..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
    </FormDialog>
  )
}
