import { useState } from 'react'
import { Plus, Edit2, Trash2, Check, Target, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { calculateCourseAverage, calculateRequiredScore } from '../../utils/grades'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'

export default function CourseGradeCard({
  course,
  learningCourses = [],
  onEditCourse,
  onDeleteCourse,
  onAddAssessment,
  onEditAssessment,
  onDeleteAssessment,
}) {
  const [expanded, setExpanded] = useState(true)

  const avg = calculateCourseAverage(course.assessments)
  const req = calculateRequiredScore(course.assessments, course.targetGrade || 'A')
  const linkedLearning = course.learningId ? learningCourses.find((c) => c.id === course.learningId) : null

  const totalAssessedWeight = (course.assessments || []).reduce((acc, a) => acc + Number(a.weight || 0), 0)

  return (
    <div className="rounded-xl border border-border/80 bg-card overflow-hidden transition-all duration-200">
      {/* Course Card Header */}
      <div className="p-4 sm:p-5 border-b border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-base text-foreground tracking-tight">{course.title}</h3>
              <Badge variant="outline" className="text-xs bg-muted/60 text-muted-foreground border-border/60">
                {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
              </Badge>
              {linkedLearning && (
                <Link
                  to="/learning"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <span>{linkedLearning.title}</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>

            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-muted-foreground" />
                Target: <strong className="text-foreground">{course.targetGrade || 'A'}</strong>
              </span>
              <span>
                Graded weight: <strong className="text-foreground">{avg.completedWeight}%</strong> of {totalAssessedWeight}%
              </span>
            </div>
          </div>

          {/* Current Grade & Action Buttons */}
          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="text-right">
              <div className="flex items-baseline gap-1.5 justify-end">
                <span className="text-2xl font-bold font-mono text-foreground">
                  {avg.currentPercent != null ? `${avg.currentPercent}%` : '—'}
                </span>
                {avg.letter !== 'N/A' && (
                  <Badge variant="outline" className="text-xs font-semibold bg-primary/10 text-primary border-primary/20">
                    {avg.letter} ({avg.gpa.toFixed(1)})
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-muted-foreground">Current Standing</span>
            </div>

            <div className="flex items-center gap-1 pl-2 border-l border-border/50">
              <button
                type="button"
                onClick={() => onEditCourse(course)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Edit Course"
                aria-label="Edit Course"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteCourse(course.id)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                title="Delete Course"
                aria-label="Delete Course"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Progress Bar for Graded Assessments */}
        <div className="mt-3.5">
          <ProgressBar
            value={avg.completedWeight}
            max={100}
            className="h-1.5"
            aria-label={`Graded percentage for ${course.title}`}
          />
        </div>

        {/* Target Grade Forecast Banner */}
        {req && (
          <div
            className={`mt-3.5 p-2.5 rounded-lg text-xs flex items-center justify-between gap-2 ${
              req.achievable
                ? 'bg-muted/50 text-muted-foreground border border-border/60'
                : 'bg-destructive/10 text-destructive border border-destructive/20'
            }`}
          >
            <span>
              Target <strong>{course.targetGrade}</strong> ({req.targetMinPercent}%): Need{' '}
              <strong className="text-foreground font-mono">{req.requiredAvgPercent}%</strong> average on remaining{' '}
              {req.remainingWeight}% weight.
            </span>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                req.achievable ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-destructive/20 text-destructive'
              }`}
            >
              {req.achievable ? 'On Track' : 'Difficult'}
            </span>
          </div>
        )}
      </div>

      {/* Assessment List & Collapsible Section */}
      <div className="bg-card/40">
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-border/40">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>Assessments ({(course.assessments || []).length})</span>
          </button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAddAssessment(course.id)}
            className="h-7 text-xs text-primary hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Evaluation
          </Button>
        </div>

        {expanded && (
          <div className="divide-y divide-border/40">
            {(!course.assessments || course.assessments.length === 0) ? (
              <div className="p-4 text-center text-xs text-muted-foreground">
                No evaluations added yet. Click &ldquo;Add Evaluation&rdquo; to add quizzes, midterms, or homework.
              </div>
            ) : (
              course.assessments.map((a) => {
                const pct = a.score != null ? Math.round((Number(a.score) / Number(a.total)) * 100) : null

                return (
                  <div
                    key={a.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-muted/30 transition-colors"
                  >
                    <div className="min-w-0 flex items-center gap-2.5 flex-1">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          a.completed ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-foreground truncate">{a.name}</span>
                      <span className="text-muted-foreground text-[11px] shrink-0 font-mono">
                        ({a.weight}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono">
                        {a.completed && a.score != null ? (
                          <span className="font-medium text-foreground">
                            {a.score} / {a.total}{' '}
                            <span className="text-muted-foreground text-[11px]">({pct}%)</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">Pending</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditAssessment(course.id, a)}
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                          title="Edit assessment"
                          aria-label="Edit assessment"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAssessment(course.id, a.id)}
                          className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete assessment"
                          aria-label="Delete assessment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}
