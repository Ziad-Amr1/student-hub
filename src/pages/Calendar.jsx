import { useState, useMemo } from 'react'
import { Calendar as CalendarIcon, Clock, CheckCircle2 } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import CalendarToolbar from './calendar/CalendarToolbar'
import MonthGrid from './calendar/MonthGrid'
import DayInspector from './calendar/DayInspector'
import AgendaView from './calendar/AgendaView'
import CreateScheduledTaskDialog from './calendar/CreateScheduledTaskDialog'
import { useTasks } from '../hooks/useTasks'
import { useLearning } from '../hooks/useLearning'
import { formatDateKey, groupTasksByDate } from '../utils/calendar'
import { taskCategoryOptions, TASK_CATEGORY_ALL } from '../utils/taskFilter'

export default function Calendar() {
  const { tasks, createTask, updateTask } = useTasks()
  const { learning } = useLearning()

  const today = useMemo(() => new Date(), [])
  const todayKey = useMemo(() => formatDateKey(today), [today])

  const [currentYear, setCurrentYear] = useState(() => today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(() => today.getMonth())
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)
  const [viewMode, setViewMode] = useState('month')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState(TASK_CATEGORY_ALL)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogDateKey, setDialogDateKey] = useState('')

  // Derive distinct category options
  const categoryOptions = useMemo(() => taskCategoryOptions(tasks), [tasks])

  // Filter tasks based on status and category
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Status filter
      if (statusFilter === 'pending' && task.status === 'done') return false
      if (statusFilter === 'done' && task.status !== 'done') return false

      // Category filter
      if (categoryFilter !== TASK_CATEGORY_ALL) {
        if (!task.category || task.category.trim().toLowerCase() !== categoryFilter.trim().toLowerCase()) {
          return false
        }
      }

      return true
    })
  }, [tasks, statusFilter, categoryFilter])

  // Group tasks into date buckets, overdue, and undated
  const { byDate, undated, overdue } = useMemo(() => {
    return groupTasksByDate(filteredTasks, today)
  }, [filteredTasks, today])

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev === 0) {
        setCurrentYear((y) => y - 1)
        return 11
      }
      return prev - 1
    })
  }

  const handleNextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev === 11) {
        setCurrentYear((y) => y + 1)
        return 0
      }
      return prev + 1
    })
  }

  const handleToday = () => {
    const now = new Date()
    setCurrentYear(now.getFullYear())
    setCurrentMonth(now.getMonth())
    setSelectedDateKey(formatDateKey(now))
  }

  // 1-Click Complete / Reopen
  const handleToggleTaskComplete = async (task) => {
    const nextStatus = task.status === 'done' ? 'unstarted' : 'done'
    await updateTask(task.id, { status: nextStatus })
  }

  // Reschedule due date
  const handleRescheduleTask = async (taskId, newDateKey) => {
    await updateTask(taskId, { dueDate: newDateKey })
  }

  // Open task creator
  const handleOpenCreate = (dateKey) => {
    setDialogDateKey(typeof dateKey === 'string' ? dateKey : selectedDateKey)
    setDialogOpen(true)
  }

  const tasksForSelectedDay = byDate[selectedDateKey] || []

  return (
    <div className="flex flex-col gap-(--layout-section-gap)">
      {/* Page Header */}
      <PageHeader
        title="Calendar & Deadlines"
        description="Plan your study schedule, track upcoming assignment deadlines, and manage your time."
      />

      {/* Main Toolbar */}
      <CalendarToolbar
        currentYear={currentYear}
        currentMonth={currentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onToday={handleToday}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        categoryOptions={categoryOptions}
        onOpenCreate={() => handleOpenCreate(selectedDateKey)}
      />

      {/* View Content */}
      {viewMode === 'month' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Month Calendar Grid */}
          <div className="lg:col-span-8">
            <MonthGrid
              currentYear={currentYear}
              currentMonth={currentMonth}
              tasksByDate={byDate}
              selectedDateKey={selectedDateKey}
              onSelectDate={setSelectedDateKey}
              onToggleTaskComplete={handleToggleTaskComplete}
            />
          </div>

          {/* Selected Day Inspector Panel */}
          <div className="lg:col-span-4 sticky top-6">
            <DayInspector
              selectedDateKey={selectedDateKey}
              tasksForDay={tasksForSelectedDay}
              overdueTasks={overdue}
              onToggleTaskComplete={handleToggleTaskComplete}
              onRescheduleTask={handleRescheduleTask}
              onOpenCreateForDay={handleOpenCreate}
            />
          </div>
        </div>
      ) : (
        /* Agenda Timeline View */
        <AgendaView
          tasksByDate={byDate}
          overdueTasks={overdue}
          undatedTasks={undated}
          onToggleTaskComplete={handleToggleTaskComplete}
          onRescheduleTask={handleRescheduleTask}
          onOpenCreateForDay={handleOpenCreate}
        />
      )}

      {/* Task Creation Modal */}
      <CreateScheduledTaskDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initialDateKey={dialogDateKey}
        onCreateTask={createTask}
      />
    </div>
  )
}
