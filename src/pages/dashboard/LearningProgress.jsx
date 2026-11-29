import { Link } from 'react-router-dom'
import { BookOpen, Check, CheckCircle2, ChevronRight, ListTodo } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import ProgressBar from '../../components/ui/ProgressBar'
import { useLearning } from '../../hooks/useLearning'
import { useTasks } from '../../hooks/useTasks'
import {
  formatLearningUnits,
  normalizeLearningEntry,
  sortLearningByUpdatedAt,
} from '../../utils/learning'

const PREVIEW_COUNT = 5

export default function LearningProgress({ className }) {
  const { learning, updateLearning } = useLearning()
  const { tasks, updateTask } = useTasks()
  const entries = learning ?? []
  const items = sortLearningByUpdatedAt(entries.map(normalizeLearningEntry)).slice(0, PREVIEW_COUNT)

  // Unit-aware progress incrementer:
  // - Books: increments by physical pages read
  // - Courses/Practice: increments by hours/minutes studied
  // - Generic: increments by tangible study session steps
  const handleUnitBump = async (item, unitDelta, unitType) => {
    let nextProgress = item.progress || 0
    let nextCompletedHours = item.completedHours

    if (unitType === 'pages' && typeof item.totalPages === 'number' && item.totalPages > 0) {
      const currentPages = Math.round(((item.progress || 0) / 100) * item.totalPages)
      const nextPages = Math.min(item.totalPages, Math.max(0, currentPages + unitDelta))
      nextProgress = Math.round((nextPages / item.totalPages) * 100)
    } else if (unitType === 'minutes' && typeof item.videoMinutes === 'number' && item.videoMinutes > 0) {
      const currentMinutes = Math.round(((item.progress || 0) / 100) * item.videoMinutes)
      const nextMinutes = Math.min(item.videoMinutes, Math.max(0, currentMinutes + unitDelta))
      nextProgress = Math.round((nextMinutes / item.videoMinutes) * 100)
    } else if (unitType === 'hours' && typeof item.targetHours === 'number' && item.targetHours > 0) {
      const currentHours = item.completedHours || 0
      nextCompletedHours = Math.min(item.targetHours, Math.max(0, Math.round((currentHours + unitDelta) * 10) / 10))
      nextProgress = Math.round((nextCompletedHours / item.targetHours) * 100)
    } else {
      // Fallback for open-ended or untargeted topics
      nextProgress = Math.min(100, Math.max(0, (item.progress || 0) + unitDelta))
    }

    const nextStatus = nextProgress >= 100 ? 'completed' : 'in-progress'
    await updateLearning(item.id, {
      progress: nextProgress,
      status: nextStatus,
      ...(nextCompletedHours !== undefined ? { completedHours: nextCompletedHours } : {}),
    })
  }

  const handleMarkComplete = async (item) => {
    await updateLearning(item.id, {
      progress: 100,
      status: 'completed',
      ...(typeof item.targetHours === 'number' ? { completedHours: item.targetHours } : {}),
    })
  }

  const handleCompleteLinkedTask = async (task) => {
    await updateTask(task.id, { status: 'done' })
  }

  return (
    <Card className={className} aria-label="Learning progress">
      <CardHeader>
        <CardTitle>Learning progress</CardTitle>
        <CardDescription>
          Tangible progress tracked in real units (pages, hours, and linked tasks).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <BookOpen className="w-(--icon-md) h-(--icon-md) text-muted-foreground" aria-hidden="true" />
            <p className="m-0 text-body-small text-muted-foreground">
              No learning goals yet — add your first course or book on the Learning page.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const units = formatLearningUnits(item)
            const isCompleted = item.status === 'completed' || (item.progress ?? 0) >= 100

            // Context connection: find the next pending task associated with this learning space
            const linkedTask = tasks?.find(
              (t) =>
                t.status !== 'done' &&
                t.status !== 'cancelled' &&
                t.category &&
                t.category.trim().toLowerCase() === item.title.trim().toLowerCase()
            )

            const isBook = item.category === 'book' && typeof item.totalPages === 'number' && item.totalPages > 0
            const isVideo = item.category === 'video'
            const hasTargetHours = typeof item.targetHours === 'number' && item.targetHours > 0

            return (
              <div key={item.id} className="flex flex-col gap-2.5 rounded-xl p-3 border border-border/60 bg-surface/40">
                {/* Title & Category Row */}
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-body-small text-foreground truncate">{item.title}</span>
                  </div>
                  <span className="text-caption font-medium uppercase tracking-wider text-muted-foreground bg-surface-muted px-2 py-0.5 rounded-md border border-border/40">
                    {item.category}
                  </span>
                </div>

                {/* Progress Bar */}
                <ProgressBar
                  value={item.progress}
                  label={`${item.title}: ${item.progress}% complete`}
                  variant={isCompleted ? 'success' : 'primary'}
                />

                {/* Metrics & Unit Steppers */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-caption">
                  {units ? (
                    <span className="font-medium text-foreground font-mono">{units} ({item.progress}%)</span>
                  ) : (
                    <span className="font-medium text-foreground font-mono">{item.progress}%</span>
                  )}

                  {!isCompleted ? (
                    <div className="flex items-center gap-1.5 font-mono ml-auto">
                      {isBook ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 5, 'pages')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 5 pages"
                          >
                            +5p
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 10, 'pages')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 10 pages"
                          >
                            +10p
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 25, 'pages')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 25 pages"
                          >
                            +25p
                          </button>
                        </>
                      ) : isVideo ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 15, 'minutes')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Watched 15 minutes"
                          >
                            +15m
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 30, 'minutes')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Watched 30 minutes"
                          >
                            +30m
                          </button>
                        </>
                      ) : hasTargetHours ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 0.5, 'hours')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 30 minutes study"
                          >
                            +30m
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 1, 'hours')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 1 hour study"
                          >
                            +1h
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUnitBump(item, 10, 'generic')}
                            className="rounded-md px-2 py-0.5 text-caption font-semibold border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                            title="Add 10% progress"
                          >
                            +10%
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleMarkComplete(item)}
                        className="rounded-md px-2 py-0.5 text-caption font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white cursor-pointer transition-colors"
                        title="Mark goal complete"
                      >
                        ✓ Done
                      </button>
                    </div>
                  ) : (
                    <span className="text-caption text-emerald-600 dark:text-emerald-400 font-bold ml-auto flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </span>
                  )}
                </div>

                {/* Connected Context: Next Pending Task for this Learning Space */}
                {linkedTask && (
                  <div className="mt-1 flex items-center justify-between gap-2 p-2 rounded-lg bg-surface border border-border/80 text-caption">
                    <div className="flex items-center gap-2 min-w-0">
                      <ListTodo className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-muted-foreground">Next task:</span>
                      <span className="font-medium text-foreground truncate">{linkedTask.title}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCompleteLinkedTask(linkedTask)}
                      className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-surface-muted hover:bg-primary hover:text-white border border-border transition-colors cursor-pointer"
                      title="Complete this task"
                    >
                      <Check className="w-3 h-3" />
                      <span>Check off</span>
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </CardContent>
      {items.length > 0 && (
        <CardFooter className="justify-end pt-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/learning" className="flex items-center gap-1">
              <span>View all learning spaces</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
