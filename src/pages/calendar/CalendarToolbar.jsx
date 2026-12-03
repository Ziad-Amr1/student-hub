import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, ListFilter, CalendarDays, ListCollapse } from 'lucide-react'
import Button from '../../components/ui/Button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/Select'
import { formatMonthYear } from '../../utils/calendar'
import { TASK_CATEGORY_ALL } from '../../utils/taskFilter'

export default function CalendarToolbar({
  currentYear,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onToday,
  viewMode,
  onViewModeChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  categoryOptions = [],
  onOpenCreate,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between shadow-xs">
      {/* Month Navigator */}
      <div className="flex items-center gap-2">
        <h2 className="text-body font-bold text-foreground min-w-[160px]">
          {formatMonthYear(currentYear, currentMonth)}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="h-8 w-8"
          >
            <ChevronLeft className="h-4 w-4 rtl:scale-x-[-1]" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onNextMonth}
            aria-label="Next month"
            className="h-8 w-8"
          >
            <ChevronRight className="h-4 w-4 rtl:scale-x-[-1]" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onToday}
            className="h-8 text-caption font-semibold px-2.5"
          >
            Today
          </Button>
        </div>
      </div>

      {/* View Switcher, Filters & Action */}
      <div className="flex flex-wrap items-center gap-2">
        {/* View Toggle */}
        <div className="concentric-outer [--concentric-outer-r:10px] [--concentric-border:1px] [--concentric-pad:2px] flex items-center rounded-[10px] border border-border bg-surface-muted p-0.5">
          <button
            type="button"
            onClick={() => onViewModeChange('month')}
            className={`concentric-inner flex items-center gap-1.5 px-2.5 py-1 text-caption font-semibold transition-colors cursor-pointer ${
              viewMode === 'month'
                ? 'bg-surface text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Month</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('agenda')}
            className={`concentric-inner flex items-center gap-1.5 px-2.5 py-1 text-caption font-semibold transition-colors cursor-pointer ${
              viewMode === 'agenda'
                ? 'bg-surface text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ListCollapse className="h-3.5 w-3.5" />
            <span>Agenda</span>
          </button>
        </div>

        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="h-8 text-caption min-w-[110px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending only</SelectItem>
            <SelectItem value="done">Completed</SelectItem>
          </SelectContent>
        </Select>

        {/* Category Filter */}
        {categoryOptions.length > 1 && (
          <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
            <SelectTrigger className="h-8 text-caption min-w-[120px] max-w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categoryOptions.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat === TASK_CATEGORY_ALL ? 'All Spaces' : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Create Scheduled Task */}
        <Button
          size="sm"
          onClick={onOpenCreate}
          className="h-8 gap-1 text-caption font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Task</span>
        </Button>
      </div>
    </div>
  )
}
