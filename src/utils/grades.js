/**
 * Academic Grades & GPA Calculator utilities for Huby
 */

export const GRADE_SCALE = [
  { letter: 'A+', min: 97, gpa: 4.0 },
  { letter: 'A',  min: 93, gpa: 4.0 },
  { letter: 'A-', min: 90, gpa: 3.7 },
  { letter: 'B+', min: 87, gpa: 3.3 },
  { letter: 'B',  min: 83, gpa: 3.0 },
  { letter: 'B-', min: 80, gpa: 2.7 },
  { letter: 'C+', min: 77, gpa: 2.3 },
  { letter: 'C',  min: 73, gpa: 2.0 },
  { letter: 'C-', min: 70, gpa: 1.7 },
  { letter: 'D+', min: 67, gpa: 1.3 },
  { letter: 'D',  min: 60, gpa: 1.0 },
  { letter: 'F',  min: 0,  gpa: 0.0 },
]

export const DEFAULT_COURSES = [
  {
    id: 'course-1',
    title: 'Data Structures & Algorithms',
    credits: 4,
    targetGrade: 'A',
    assessments: [
      { id: 'a1', name: 'Homework 1 (Trees & Graphs)', weight: 15, score: 95, total: 100, completed: true },
      { id: 'a2', name: 'Midterm Exam', weight: 35, score: 91, total: 100, completed: true },
      { id: 'a3', name: 'Programming Project', weight: 20, score: null, total: 100, completed: false },
      { id: 'a4', name: 'Final Comprehensive Exam', weight: 30, score: null, total: 100, completed: false },
    ],
  },
  {
    id: 'course-2',
    title: 'Operating Systems',
    credits: 3,
    targetGrade: 'A-',
    assessments: [
      { id: 'b1', name: 'Lab 1: Process Scheduling', weight: 20, score: 88, total: 100, completed: true },
      { id: 'b2', name: 'Midterm Exam', weight: 30, score: 85, total: 100, completed: true },
      { id: 'b3', name: 'Final Exam', weight: 50, score: null, total: 100, completed: false },
    ],
  },
  {
    id: 'course-3',
    title: 'Linear Algebra',
    credits: 3,
    targetGrade: 'A',
    assessments: [
      { id: 'c1', name: 'Weekly Problem Sets', weight: 25, score: 98, total: 100, completed: true },
      { id: 'c2', name: 'Midterm 1', weight: 25, score: 94, total: 100, completed: true },
      { id: 'c3', name: 'Midterm 2', weight: 25, score: null, total: 100, completed: false },
      { id: 'c4', name: 'Final Exam', weight: 25, score: null, total: 100, completed: false },
    ],
  },
]

/**
 * Returns letter grade and grade points (GPA) from a percentage score (0-100)
 */
export function percentageToGrade(pct) {
  if (pct == null || isNaN(pct)) {
    return { letter: 'N/A', gpa: 0 }
  }
  const rounded = Math.round(pct * 10) / 10
  const match = GRADE_SCALE.find((g) => rounded >= g.min)
  return match || GRADE_SCALE[GRADE_SCALE.length - 1]
}

/**
 * Calculates current course average percentage from completed assessments
 */
export function calculateCourseAverage(assessments = []) {
  const completed = assessments.filter((a) => a.completed && a.score != null && a.total > 0 && a.weight > 0)
  if (completed.length === 0) {
    return { currentPercent: null, completedWeight: 0, letter: 'N/A', gpa: 0 }
  }

  const completedWeight = completed.reduce((sum, a) => sum + Number(a.weight || 0), 0)
  if (completedWeight === 0) {
    return { currentPercent: null, completedWeight: 0, letter: 'N/A', gpa: 0 }
  }

  const weightedScoreSum = completed.reduce((sum, a) => {
    const rawPct = (Number(a.score) / Number(a.total)) * 100
    return sum + rawPct * Number(a.weight)
  }, 0)

  const currentPercent = weightedScoreSum / completedWeight
  const gradeInfo = percentageToGrade(currentPercent)

  return {
    currentPercent: Math.round(currentPercent * 10) / 10,
    completedWeight,
    letter: gradeInfo.letter,
    gpa: gradeInfo.gpa,
  }
}

/**
 * Calculates the required average percentage on remaining assignments to achieve target letter grade
 */
export function calculateRequiredScore(assessments = [], targetLetter = 'A') {
  const targetSpec = GRADE_SCALE.find((g) => g.letter === targetLetter) || GRADE_SCALE[0]
  const targetMinPercent = targetSpec.min

  const completed = assessments.filter((a) => a.completed && a.score != null && a.total > 0 && a.weight > 0)
  const remaining = assessments.filter((a) => !a.completed || a.score == null)

  const remainingWeight = remaining.reduce((sum, a) => sum + Number(a.weight || 0), 0)
  if (remainingWeight === 0) {
    return null // No remaining weight to adjust
  }

  const earnedWeightedPoints = completed.reduce((sum, a) => {
    const rawPct = (Number(a.score) / Number(a.total)) * 100
    return sum + (rawPct * Number(a.weight)) / 100
  }, 0)

  const neededPoints = targetMinPercent - earnedWeightedPoints
  const requiredAvgPercent = (neededPoints / remainingWeight) * 100

  return {
    targetMinPercent,
    remainingWeight,
    requiredAvgPercent: Math.round(requiredAvgPercent * 10) / 10,
    achievable: requiredAvgPercent <= 100,
  }
}

/**
 * Calculates cumulative GPA across all courses weighted by credits
 */
export function calculateCumulativeGPA(courses = []) {
  let totalCredits = 0
  let totalGradePoints = 0
  let coursesGraded = 0

  courses.forEach((course) => {
    const avg = calculateCourseAverage(course.assessments)
    const credits = Number(course.credits) || 0
    if (avg.currentPercent != null && credits > 0) {
      totalCredits += credits
      totalGradePoints += avg.gpa * credits
      coursesGraded += 1
    }
  })

  if (totalCredits === 0) {
    return { gpa: 0, totalCredits: 0, coursesGraded: 0, standing: 'N/A' }
  }

  const gpa = Math.round((totalGradePoints / totalCredits) * 100) / 100
  let standing = 'Good Standing'
  if (gpa >= 3.8) standing = "President's Honors"
  else if (gpa >= 3.5) standing = "Dean's List"
  else if (gpa < 2.0) standing = 'Academic Warning'

  return {
    gpa,
    totalCredits,
    coursesGraded,
    standing,
  }
}
