import { Clock, MapPin, User, ExternalLink, Edit2, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CLASS_COLORS, formatTimeRange } from '../../utils/schedule'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'

export default function ClassCard({ cls, learningCourses = [], onEdit, onDelete, compact = false }) {
  const colorSpec = CLASS_COLORS.find((c) => c.value === cls.color) || CLASS_COLORS[0]
  const linkedCourse = cls.learningId ? learningCourses.find((c) => c.id === cls.learningId) : null

  return (
    <div
      className={`group relative rounded-xl border p-3.5 transition-all duration-200 bg-surface hover:border-border/80 ${colorSpec.border}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${colorSpec.dot}`} aria-hidden="true" />
          <Badge variant="outline" className={`text-xs capitalize font-medium ${colorSpec.bg} ${colorSpec.text} border-transparent`}>
            {cls.type}
          </Badge>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(cls)}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Edit class"
              aria-label="Edit class"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(cls.id)}
              className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Delete class"
              aria-label="Delete class"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <h4 className="mt-2 font-medium text-sm text-foreground tracking-tight line-clamp-2">
        {cls.title}
      </h4>

      <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 font-medium text-foreground/80">
          <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="bidi-isolate-ltr">{formatTimeRange(cls.startTime, cls.endTime)}</span>
        </div>

        {cls.location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{cls.location}</span>
          </div>
        )}

        {cls.instructor && (
          <div className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{cls.instructor}</span>
          </div>
        )}
      </div>

      {linkedCourse && (
        <div className="mt-3 pt-2.5 border-t border-border/50">
          <Link
            to="/learning"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            <span>Linked: {linkedCourse.title}</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  )
}
