import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/NativeSelect'
import Button from '../../components/ui/Button'
import { HABIT_CATEGORIES } from '../../utils/habits'

export default function AddHabitDialog({
  isOpen,
  onClose,
  onSave,
  editingHabit = null,
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('study')
  const [frequency, setFrequency] = useState('daily')
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState('7')
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingHabit) {
      setTitle(editingHabit.title || '')
      setCategory(editingHabit.category || 'study')
      setFrequency(editingHabit.frequency || 'daily')
      setTargetDaysPerWeek(String(editingHabit.targetDaysPerWeek || 7))
    } else {
      setTitle('')
      setCategory('study')
      setFrequency('daily')
      setTargetDaysPerWeek('7')
    }
    setError('')
  }, [editingHabit, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please provide a habit title.')
      return
    }

    onSave({
      id: editingHabit?.id || `habit-${Date.now()}`,
      title: title.trim(),
      category,
      frequency,
      targetDaysPerWeek: parseInt(targetDaysPerWeek, 10) || 7,
      completedDates: editingHabit?.completedDates || {},
      createdAt: editingHabit?.createdAt || new Date().toISOString().slice(0, 10),
    })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingHabit ? 'Edit Habit' : 'Create Study Habit or Routine'}
      description="Build consistent daily academic habits, attendance, and routines."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Habit or Routine Name</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Read 25 pages of course textbook"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Category</label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {HABIT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Frequency</label>
            <Select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="daily">Every day (7 days/wk)</option>
              <option value="weekdays">Weekdays (Mon - Fri)</option>
              <option value="weekends">Weekends only</option>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingHabit ? 'Save Changes' : 'Create Habit'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
