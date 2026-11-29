import { useState, useEffect } from 'react'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

export default function AddAssessmentDialog({
  isOpen,
  onClose,
  onSave,
  editingAssessment = null,
  totalCurrentWeight = 0,
}) {
  const [name, setName] = useState('')
  const [weight, setWeight] = useState('')
  const [score, setScore] = useState('')
  const [total, setTotal] = useState('100')
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingAssessment) {
      setName(editingAssessment.name || '')
      setWeight(String(editingAssessment.weight || ''))
      setScore(editingAssessment.score != null ? String(editingAssessment.score) : '')
      setTotal(String(editingAssessment.total || '100'))
      setCompleted(Boolean(editingAssessment.completed))
    } else {
      setName('')
      setWeight('')
      setScore('')
      setTotal('100')
      setCompleted(false)
    }
    setError('')
  }, [editingAssessment, isOpen])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please provide an assessment name.')
      return
    }

    const numWeight = parseFloat(weight)
    if (isNaN(numWeight) || numWeight <= 0) {
      setError('Weight percentage must be greater than 0.')
      return
    }

    const numTotal = parseFloat(total)
    if (isNaN(numTotal) || numTotal <= 0) {
      setError('Total points must be greater than 0.')
      return
    }

    let parsedScore = null
    if (completed || score !== '') {
      parsedScore = parseFloat(score)
      if (isNaN(parsedScore) || parsedScore < 0) {
        setError('Please provide a valid earned score.')
        return
      }
    }

    onSave({
      id: editingAssessment?.id || `asm-${Date.now()}`,
      name: name.trim(),
      weight: numWeight,
      score: parsedScore,
      total: numTotal,
      completed: completed || (parsedScore != null && score !== ''),
    })
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingAssessment ? 'Edit Assessment' : 'Add Graded Assessment'}
      description="Enter the weight percentage and score for this evaluation."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-2.5 rounded-lg text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">Assessment Name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Midterm Examination or Final Project"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Weight (%)</label>
            <Input
              type="number"
              min="1"
              max="100"
              step="0.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g. 25"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Score Earned</label>
            <Input
              type="number"
              min="0"
              step="0.5"
              value={score}
              onChange={(e) => {
                setScore(e.target.value)
                if (e.target.value !== '') setCompleted(true)
              }}
              placeholder="e.g. 88"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Out of (Max Points)</label>
            <Input
              type="number"
              min="1"
              step="0.5"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              required
            />
          </div>
        </div>

        <label className="flex items-center gap-2 pt-1 text-xs text-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="rounded border-border text-primary focus:ring-primary/20"
          />
          <span>Mark as graded / completed</span>
        </label>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            {editingAssessment ? 'Save Assessment' : 'Add Assessment'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
