import { useState, useMemo } from 'react'
import { Plus, CheckSquare } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import HabitsOverview from './habits/HabitsOverview'
import HabitItemRow from './habits/HabitItemRow'
import AddHabitDialog from './habits/AddHabitDialog'
import { DEFAULT_HABITS, getLastNDays, deriveHabitsSummary, HABIT_CATEGORIES } from '../utils/habits'

const STORAGE_KEY = 'student-hub:habits'

export default function Habits() {
  const [habits, setHabits] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : DEFAULT_HABITS
    } catch {
      return DEFAULT_HABITS
    }
  })

  const [activeCategory, setActiveCategory] = useState('all')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)

  const persistHabits = (updated) => {
    setHabits(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // ignore
    }
  }

  const handleToggleDate = (habitId, isoDate) => {
    const next = habits.map((h) => {
      if (h.id !== habitId) return h
      const currentVal = Boolean(h.completedDates?.[isoDate])
      const nextDates = { ...h.completedDates, [isoDate]: !currentVal }
      return { ...h, completedDates: nextDates }
    })
    persistHabits(next)
  }

  const handleSaveHabit = (habitData) => {
    if (editingHabit) {
      const next = habits.map((h) => (h.id === habitData.id ? habitData : h))
      persistHabits(next)
    } else {
      const next = [...habits, habitData]
      persistHabits(next)
    }
  }

  const handleDeleteHabit = (id) => {
    if (window.confirm('Are you sure you want to delete this habit and its history?')) {
      const next = habits.filter((h) => h.id !== id)
      persistHabits(next)
    }
  }

  const last7Days = useMemo(() => getLastNDays(7), [])
  const summary = useMemo(() => deriveHabitsSummary(habits), [habits])

  const filteredHabits = useMemo(() => {
    if (activeCategory === 'all') return habits
    return habits.filter((h) => h.category === activeCategory)
  }, [habits, activeCategory])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits & Attendance"
        description="Build reliable academic routines, track daily lecture attendance, and build streaks."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditingHabit(null)
              setIsDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Habit
          </Button>
        }
      />

      {/* Progress & Streak Overview */}
      <HabitsOverview summary={summary} />

      {/* Category filter pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
            activeCategory === 'all'
              ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
              : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          All Routines ({habits.length})
        </button>

        {HABIT_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.value
          const count = habits.filter((h) => h.category === cat.value).length

          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setActiveCategory(cat.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-card text-muted-foreground'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Habit list */}
      <div className="space-y-3">
        {filteredHabits.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed border-border/80 bg-card/50">
            <CheckSquare className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-60" />
            <h3 className="font-semibold text-base text-foreground">No habits found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Create a new daily routine or attendance checkpoint to start building your streak.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingHabit(null)
                setIsDialogOpen(true)
              }}
              className="mt-4"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Habit
            </Button>
          </div>
        ) : (
          filteredHabits.map((habit) => (
            <HabitItemRow
              key={habit.id}
              habit={habit}
              last7Days={last7Days}
              onToggleDate={handleToggleDate}
              onEdit={(h) => {
                setEditingHabit(h)
                setIsDialogOpen(true)
              }}
              onDelete={handleDeleteHabit}
            />
          ))
        )}
      </div>

      {/* Add / Edit Dialog */}
      <AddHabitDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSave={handleSaveHabit}
        editingHabit={editingHabit}
      />
    </div>
  )
}
