import { Award, BookOpen, CheckCircle2, TrendingUp } from 'lucide-react'

export default function GpaSummaryCard({ stats }) {
  const { gpa, totalCredits, coursesGraded, standing } = stats

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* Cumulative GPA */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Award className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Cumulative GPA
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
              {gpa.toFixed(2)}
            </span>
            <span className="text-xs text-muted-foreground">/ 4.0</span>
          </div>
        </div>
      </div>

      {/* Academic Standing */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <TrendingUp className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Academic Status
          </span>
          <p className="text-sm font-semibold text-foreground truncate mt-0.5">
            {standing}
          </p>
        </div>
      </div>

      {/* Credits Earned */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <BookOpen className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Graded Credits
          </span>
          <p className="text-sm font-semibold text-foreground mt-0.5">
            {totalCredits} <span className="text-xs font-normal text-muted-foreground">credits</span>
          </p>
        </div>
      </div>

      {/* Active Courses */}
      <div className="rounded-xl border border-border/80 bg-card p-4 flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
            Graded Courses
          </span>
          <p className="text-sm font-semibold text-foreground mt-0.5">
            {coursesGraded} <span className="text-xs font-normal text-muted-foreground">in calculation</span>
          </p>
        </div>
      </div>
    </div>
  )
}
