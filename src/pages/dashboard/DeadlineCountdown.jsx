import { useState, useEffect } from 'react'
import { Calendar, Clock, Flame, Sparkles } from 'lucide-react'
import { useTasks } from '../../hooks/useTasks'
import { Card } from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import { cx } from '../../utils/cx'

const STORAGE_KEY = 'student-hub:target-milestone'

export default function DeadlineCountdown({ className }) {
  const { tasks } = useTasks()
  const [customMilestone, setCustomMilestone] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [customTitle, setCustomTitle] = useState('')
  const [customDate, setCustomDate] = useState('')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        setCustomMilestone(parsed)
      }
    } catch {
      // ignore
    }
  }, [])

  // Find next upcoming task with a dueDate
  const upcomingTask = [...tasks]
    .filter((t) => t.dueDate && t.status !== 'done' && t.status !== 'cancelled')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0]

  const targetDateStr = customMilestone?.date || upcomingTask?.dueDate
  const targetTitle = customMilestone?.title || upcomingTask?.title

  const calculateDaysLeft = (targetStr) => {
    if (!targetStr) return null
    const target = new Date(targetStr)
    const now = new Date()
    target.setHours(23, 59, 59, 999)
    now.setHours(0, 0, 0, 0)
    const diffMs = target.getTime() - now.getTime()
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  }

  const daysLeft = calculateDaysLeft(targetDateStr)

  const handleSaveCustom = (e) => {
    e.preventDefault()
    if (!customTitle.trim() || !customDate) return
    const newMilestone = { title: customTitle.trim(), date: customDate }
    setCustomMilestone(newMilestone)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newMilestone))
    } catch {
      // ignore
    }
    setIsEditing(false)
  }

  const handleClearCustom = () => {
    setCustomMilestone(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setIsEditing(false)
  }

  if (!targetDateStr && !isEditing) {
    return (
      <Card className={cx('p-3.5 flex items-center justify-between gap-3 bg-surface-muted/50 border-dashed border-border', className)}>
        <div className="flex items-center gap-2.5 text-muted-foreground text-body-small">
          <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>No upcoming exam or target deadline set.</span>
        </div>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="text-caption font-medium text-primary hover:underline cursor-pointer"
        >
          + Set Target Exam/Deadline
        </button>
      </Card>
    )
  }

  const getUrgencyBadge = (days) => {
    if (days === null) return { variant: 'outline', text: 'No date' }
    if (days < 0) return { variant: 'danger', text: `${Math.abs(days)}d Overdue!` }
    if (days === 0) return { variant: 'danger', text: 'Due Today!' }
    if (days === 1) return { variant: 'warning', text: 'Tomorrow' }
    if (days <= 3) return { variant: 'warning', text: `${days} days left` }
    return { variant: 'info', text: `${days} days left` }
  }

  const urgency = getUrgencyBadge(daysLeft)

  return (
    <Card className={cx('relative overflow-hidden p-4 border transition-all', className)}>
      {isEditing ? (
        <form onSubmit={handleSaveCustom} className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-body-small font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              Set Major Milestone / Exam
            </span>
            {customMilestone && (
              <button
                type="button"
                onClick={handleClearCustom}
                className="text-caption text-destructive hover:underline cursor-pointer"
              >
                Reset to automatic
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="e.g. Final Exams, CS Thesis"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="rounded-md border border-input bg-surface px-3 py-1.5 text-body-small"
              required
            />
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="rounded-md border border-input bg-surface px-3 py-1.5 text-body-small"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="text-caption px-3 py-1 rounded-md text-muted-foreground hover:bg-surface-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="text-caption px-3 py-1 rounded-md bg-primary text-primary-foreground font-medium"
            >
              Save Milestone
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={cx(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold font-mono text-sm border',
              daysLeft !== null && daysLeft <= 2
                ? 'bg-rose-500/10 text-rose-600 border-rose-500/30 dark:text-rose-400'
                : 'bg-primary/10 text-primary border-primary/20'
            )}>
              {daysLeft !== null && daysLeft <= 3 ? (
                <Flame className="h-5 w-5 animate-pulse text-amber-500" />
              ) : (
                <Clock className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-body-small font-semibold text-foreground">
                  {targetTitle}
                </span>
                <Badge variant={urgency.variant}>{urgency.text}</Badge>
              </div>
              <p className="text-caption text-muted-foreground">
                Target date: {new Date(targetDateStr).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                {customMilestone ? ' (Custom milestone)' : ' (Next deadline)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomTitle(customMilestone?.title || '')
              setCustomDate(customMilestone?.date || '')
              setIsEditing(true)
            }}
            className="text-caption font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {customMilestone ? 'Edit' : 'Change Target'}
          </button>
        </div>
      )}
    </Card>
  )
}
