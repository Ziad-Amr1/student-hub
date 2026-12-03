import { useState, useMemo } from 'react'
import { Plus, LayoutGrid, Calendar as CalendarIcon } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import WeeklyMatrix from './schedule/WeeklyMatrix'
import DayListView from './schedule/DayListView'
import AddClassDialog from './schedule/AddClassDialog'
import ScheduleSummaryBar from './schedule/ScheduleSummaryBar'
import { useLearning } from '../hooks/useLearning'
import { useSchedule } from '../hooks/useSchedule'
import { groupClassesByDay } from '../utils/schedule'

export default function Schedule() {
  const { learning } = useLearning()
  const { classes: rawClasses, createClass, updateClass, deleteClass } = useSchedule()
  const classes = useMemo(() => rawClasses ?? [], [rawClasses])

  const [viewMode, setViewMode] = useState('matrix') // 'matrix' | 'list'
  const [showWeekends, setShowWeekends] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [prefilledDay, setPrefilledDay] = useState('monday')

  const handleSaveClass = async (classData) => {
    if (editingClass) {
      const { id, ...patch } = classData
      await updateClass(editingClass.id, patch)
    } else {
      await createClass(classData)
    }
  }

  const handleDeleteClass = async (id) => {
    if (window.confirm('Are you sure you want to remove this class from your timetable?')) {
      await deleteClass(id)
    }
  }

  const handleEditClass = (cls) => {
    setEditingClass(cls)
    setIsDialogOpen(true)
  }

  const handleAddForDay = (dayKey) => {
    setPrefilledDay(dayKey)
    setEditingClass(null)
    setIsDialogOpen(true)
  }

  const handleOpenAdd = () => {
    setPrefilledDay('monday')
    setEditingClass(null)
    setIsDialogOpen(true)
  }

  const groupedClasses = useMemo(() => groupClassesByDay(classes), [classes])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Schedule"
        description="Weekly timetable for lectures, laboratory sessions, and tutorials."
        actions={
          <Button variant="primary" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4 me-1.5" />
            Add Class
          </Button>
        }
      />

      <ScheduleSummaryBar classes={classes} />

      {/* View Switcher & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="concentric-outer [--concentric-outer-r:var(--radius-lg)] [--concentric-border:1px] [--concentric-pad:4px] flex items-center gap-1.5 rounded-lg border border-border/80 p-1 bg-muted/40">
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`concentric-inner inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'matrix'
                ? 'bg-surface text-foreground shadow-xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Weekly Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`concentric-inner inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-surface text-foreground shadow-xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Daily Agenda</span>
          </button>
        </div>

        {viewMode === 'matrix' && (
          <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showWeekends}
              onChange={(e) => setShowWeekends(e.target.checked)}
              className="rounded border-border text-primary focus:ring-primary/20"
            />
            <span>Include Saturday & Sunday</span>
          </label>
        )}
      </div>

      {/* Main Content Area */}
      {viewMode === 'matrix' ? (
        <WeeklyMatrix
          groupedClasses={groupedClasses}
          learningCourses={learning}
          onEditClass={handleEditClass}
          onDeleteClass={handleDeleteClass}
          onAddForDay={handleAddForDay}
          showWeekends={showWeekends}
        />
      ) : (
        <DayListView
          groupedClasses={groupedClasses}
          learningCourses={learning}
          onEditClass={handleEditClass}
          onDeleteClass={handleDeleteClass}
          onAddForDay={handleAddForDay}
        />
      )}

      {/* Add / Edit Class Dialog */}
      <AddClassDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSave={handleSaveClass}
        editingClass={editingClass ? { ...editingClass, day: editingClass.day || prefilledDay } : { day: prefilledDay }}
        learningCourses={learning}
        allClasses={classes}
      />
    </div>
  )
}
