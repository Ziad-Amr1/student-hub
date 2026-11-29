import { useState, useMemo } from 'react'
import { Plus, GraduationCap } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import Button from '../components/ui/Button'
import GpaSummaryCard from './grades/GpaSummaryCard'
import CourseGradeCard from './grades/CourseGradeCard'
import AddCourseDialog from './grades/AddCourseDialog'
import AddAssessmentDialog from './grades/AddAssessmentDialog'
import { useLearning } from '../hooks/useLearning'
import { DEFAULT_COURSES, calculateCumulativeGPA } from '../utils/grades'

const STORAGE_KEY = 'student-hub:grades-courses'

export default function Grades() {
  const { learning } = useLearning()

  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : DEFAULT_COURSES
    } catch {
      return DEFAULT_COURSES
    }
  })

  const [isCourseDialogOpen, setIsCourseDialogOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)

  const [isAssessmentDialogOpen, setIsAssessmentDialogOpen] = useState(false)
  const [targetCourseId, setTargetCourseId] = useState(null)
  const [editingAssessment, setEditingAssessment] = useState(null)

  const persistCourses = (updated) => {
    setCourses(updated)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // ignore
    }
  }

  // Course handlers
  const handleSaveCourse = (courseData) => {
    if (editingCourse) {
      const next = courses.map((c) => (c.id === courseData.id ? { ...courseData, assessments: c.assessments } : c))
      persistCourses(next)
    } else {
      const next = [...courses, courseData]
      persistCourses(next)
    }
  }

  const handleDeleteCourse = (id) => {
    if (window.confirm('Are you sure you want to delete this course and its grades?')) {
      const next = courses.filter((c) => c.id !== id)
      persistCourses(next)
    }
  }

  // Assessment handlers
  const handleOpenAddAssessment = (courseId) => {
    setTargetCourseId(courseId)
    setEditingAssessment(null)
    setIsAssessmentDialogOpen(true)
  }

  const handleOpenEditAssessment = (courseId, assessment) => {
    setTargetCourseId(courseId)
    setEditingAssessment(assessment)
    setIsAssessmentDialogOpen(true)
  }

  const handleSaveAssessment = (assessmentData) => {
    const next = courses.map((c) => {
      if (c.id !== targetCourseId) return c
      const currentList = c.assessments || []
      const exists = currentList.some((a) => a.id === assessmentData.id)
      const updatedList = exists
        ? currentList.map((a) => (a.id === assessmentData.id ? assessmentData : a))
        : [...currentList, assessmentData]
      return { ...c, assessments: updatedList }
    })
    persistCourses(next)
  }

  const handleDeleteAssessment = (courseId, assessmentId) => {
    const next = courses.map((c) => {
      if (c.id !== courseId) return c
      return {
        ...c,
        assessments: (c.assessments || []).filter((a) => a.id !== assessmentId),
      }
    })
    persistCourses(next)
  }

  const cumulativeStats = useMemo(() => calculateCumulativeGPA(courses), [courses])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grades & GPA"
        description="Calculate cumulative GPA, monitor assessment weights, and forecast target scores."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditingCourse(null)
              setIsCourseDialogOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Course
          </Button>
        }
      />

      {/* GPA & Standing Summary */}
      <GpaSummaryCard stats={cumulativeStats} />

      {/* Course List */}
      <div className="space-y-4">
        {courses.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed border-border/80 bg-card/50">
            <GraduationCap className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-60" />
            <h3 className="font-semibold text-base text-foreground">No courses tracked yet</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add your current term courses and assessment weights to unlock live GPA calculations.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingCourse(null)
                setIsCourseDialogOpen(true)
              }}
              className="mt-4"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Course
            </Button>
          </div>
        ) : (
          courses.map((course) => (
            <CourseGradeCard
              key={course.id}
              course={course}
              learningCourses={learning}
              onEditCourse={(c) => {
                setEditingCourse(c)
                setIsCourseDialogOpen(true)
              }}
              onDeleteCourse={handleDeleteCourse}
              onAddAssessment={handleOpenAddAssessment}
              onEditAssessment={handleOpenEditAssessment}
              onDeleteAssessment={handleDeleteAssessment}
            />
          ))
        )}
      </div>

      {/* Add / Edit Course Dialog */}
      <AddCourseDialog
        isOpen={isCourseDialogOpen}
        onClose={() => setIsCourseDialogOpen(false)}
        onSave={handleSaveCourse}
        editingCourse={editingCourse}
        learningCourses={learning}
      />

      {/* Add / Edit Assessment Dialog */}
      <AddAssessmentDialog
        isOpen={isAssessmentDialogOpen}
        onClose={() => setIsAssessmentDialogOpen(false)}
        onSave={handleSaveAssessment}
        editingAssessment={editingAssessment}
      />
    </div>
  )
}
