import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/NativeSelect'
import Button from '../../components/ui/Button'
import { GRADE_SCALE } from '../../utils/grades'

export default function AddCourseDialog({
  isOpen,
  onClose,
  onSave,
  editingCourse = null,
  learningCourses = [],
}) {
  const [title, setTitle] = useState('')
  const [credits, setCredits] = useState('3')
  const [targetGrade, setTargetGrade] = useState('A')
  const [learningId, setLearningId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingCourse) {
      setTitle(editingCourse.title || '')
      setCredits(String(editingCourse.credits || 3))
      setTargetGrade(editingCourse.targetGrade || 'A')
      setLearningId(editingCourse.learningId || '')
    } else {
      setTitle('')
      setCredits('3')
      setTargetGrade('A')
      setLearningId('')
    }
    setError('')
  }, [editingCourse, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please provide a course title.')
      return
    }

    const numCredits = parseFloat(credits)
    if (isNaN(numCredits) || numCredits <= 0) {
      setError('Please provide valid credit hours.')
      return
    }

    onSave({
      id: editingCourse?.id || `course-${Date.now()}`,
      title: title.trim(),
      credits: numCredits,
      targetGrade,
      learningId: learningId || null,
      assessments: editingCourse?.assessments || [],
    })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingCourse ? 'Edit Course' : 'Add Academic Course'}
      description="Track graded evaluations, weights, and GPA for this course."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Course Title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Distributed Operating Systems"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Credit Hours</label>
            <Input
              type="number"
              min="0.5"
              step="0.5"
              max="12"
              value={credits}
              onChange={(e) => setCredits(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Target Grade</label>
            <Select value={targetGrade} onChange={(e) => setTargetGrade(e.target.value)}>
              {GRADE_SCALE.map((g) => (
                <option key={g.letter} value={g.letter}>
                  {g.letter} ({g.gpa.toFixed(1)} GPA)
                </option>
              ))}
            </Select>
          </div>
        </div>

        {learningCourses.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Link with Learning Space (Optional)
            </label>
            <Select value={learningId} onChange={(e) => setLearningId(e.target.value)}>
              <option value="">None (Independent course)</option>
              {learningCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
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
            {editingCourse ? 'Save Changes' : 'Create Course'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
