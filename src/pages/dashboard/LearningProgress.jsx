import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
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
import {
  formatLearningUnits,
  normalizeLearningEntry,
  sortLearningByUpdatedAt,
} from '../../utils/learning'

const PREVIEW_COUNT = 5

// Fed by the shared backend-backed learning store (Phase D-3) — live-syncs
// with anything the Learning page edits, exactly like Dashboard↔Tasks in 07.5.
export default function LearningProgress({ className }) {
  const { learning, updateLearning } = useLearning()
  const entries = learning ?? []
  const items = sortLearningByUpdatedAt(entries.map(normalizeLearningEntry)).slice(0, PREVIEW_COUNT)

  const handleBump = async (item, delta) => {
    const next = Math.min(100, Math.max(0, (item.progress || 0) + delta))
    const status = next === 100 ? 'completed' : 'in-progress'
    await updateLearning(item.id, { progress: next, status })
  }

  return (
    <Card className={className} aria-label="Learning progress">
      <CardHeader>
        <CardTitle>Learning progress</CardTitle>
        <CardDescription>How far along your courses and reading are.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <BookOpen className="w-(--icon-md) h-(--icon-md) text-muted-foreground" aria-hidden="true" />
            <p className="m-0 text-body-small text-muted-foreground">
              No learning goals yet — add your first one on the Learning page.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const units = formatLearningUnits(item)
            return (
              <div key={item.id} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-medium text-body-small">{item.title}</p>
                  <p className="text-caption text-muted-foreground">{item.category}</p>
                </div>
                <ProgressBar value={item.progress} label={`${item.title}: ${item.progress}% complete`} />
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {units && <p className="text-body-small text-muted-foreground">{units}</p>}
                  {item.progress < 100 ? (
                    <div className="flex items-center gap-1.5 font-mono ml-auto">
                      <button
                        type="button"
                        onClick={() => handleBump(item, 5)}
                        className="rounded px-1.5 py-0.5 text-caption font-medium border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                        title="Bump progress by +5%"
                      >
                        +5%
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBump(item, 10)}
                        className="rounded px-1.5 py-0.5 text-caption font-medium border border-border bg-surface hover:bg-surface-muted hover:border-primary/50 cursor-pointer transition-colors"
                        title="Bump progress by +10%"
                      >
                        +10%
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBump(item, 100 - item.progress)}
                        className="rounded px-1.5 py-0.5 text-caption font-medium border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white cursor-pointer transition-colors"
                        title="Mark complete"
                      >
                        ✓ Done
                      </button>
                    </div>
                  ) : (
                    <span className="text-caption text-emerald-600 dark:text-emerald-400 font-medium ml-auto">
                      ✓ Completed
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </CardContent>
      {items.length > 0 && (
        <CardFooter className="justify-end">
          <Button as={Link} to="/learning" variant="ghost" size="sm">
            View all learning
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}