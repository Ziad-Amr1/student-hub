import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/NativeSelect'
import Button from '../../components/ui/Button'
import { DAYS_OF_WEEK, CLASS_TYPES, CLASS_COLORS, hasTimeConflict } from '../../utils/schedule'

export default function AddClassDialog({
  isOpen,
  onClose,
  onSave,
  editingClass = null,
  learningCourses = [],
  allClasses = [],
}) {
  const [title, setTitle] = useState('')
  const [day, setDay] = useState('monday')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:30')
  const [location, setLocation] = useState('')
  const [instructor, setInstructor] = useState('')
  const [type, setType] = useState('lecture')
  const [color, setColor] = useState('blue')
  const [learningId, setLearningId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingClass) {
      setTitle(editingClass.title || '')
      setDay(editingClass.day || 'monday')
      setStartTime(editingClass.startTime || '09:00')
      setEndTime(editingClass.endTime || '10:30')
      setLocation(editingClass.location || '')
      setInstructor(editingClass.instructor || '')
      setType(editingClass.type || 'lecture')
      setColor(editingClass.color || 'blue')
      setLearningId(editingClass.learningId || '')
    } else {
      setTitle('')
      setDay('monday')
      setStartTime('09:00')
      setEndTime('10:30')
      setLocation('')
      setInstructor('')
      setType('lecture')
      setColor('blue')
      setLearningId('')
    }
    setError('')
  }, [editingClass, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please provide a class title.')
      return
    }

    if (startTime >= endTime) {
      setError('Start time must be before end time.')
      return
    }

    const payload = {
      id: editingClass?.id || `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      day,
      startTime,
      endTime,
      location: location.trim(),
      instructor: instructor.trim(),
      type,
      color,
      learningId: learningId || null,
    }

    // Check potential time conflict warning
    const conflict = allClasses.find((c) => hasTimeConflict(payload, c))
    if (conflict) {
      // Allow saving with conflict or warn: we allow it but notify if needed, or simply save
    }

    onSave(payload)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingClass ? 'Edit Scheduled Class' : 'Add Class to Timetable'}
      description="Keep your weekly schedule organized with locations, instructors, and course links."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Class / Lecture Title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Distributed Systems Lecture"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Day of Week</label>
            <Select value={day} onChange={(e) => setDay(e.target.value)}>
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Start Time</label>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">End Time</label>
            <Input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Room / Location</label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Science Hall 202 or Zoom"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Instructor / Professor</label>
            <Input
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="e.g. Prof. Robert Martin"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Session Type</label>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {CLASS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Color Tag</label>
            <Select value={color} onChange={(e) => setColor(e.target.value)}>
              {CLASS_COLORS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {learningCourses.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Link to Learning Space (Optional)
            </label>
            <Select value={learningId} onChange={(e) => setLearningId(e.target.value)}>
              <option value="">No linked learning space</option>
              {learningCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingClass ? 'Save Changes' : 'Add to Schedule'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
