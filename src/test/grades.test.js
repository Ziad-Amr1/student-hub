import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  percentageToGrade,
  calculateCourseAverage,
  calculateRequiredScore,
  calculateCumulativeGPA,
  DEFAULT_COURSES,
} from '../utils/grades.js'

describe('grades utils', () => {
  it('converts percentages to letter grades and GPA points', () => {
    assert.deepEqual(percentageToGrade(98), { letter: 'A+', min: 97, gpa: 4.0 })
    assert.deepEqual(percentageToGrade(93), { letter: 'A', min: 93, gpa: 4.0 })
    assert.deepEqual(percentageToGrade(88), { letter: 'B+', min: 87, gpa: 3.3 })
    assert.deepEqual(percentageToGrade(75), { letter: 'C', min: 73, gpa: 2.0 })
    assert.deepEqual(percentageToGrade(55), { letter: 'F', min: 0, gpa: 0.0 })
    assert.deepEqual(percentageToGrade(null), { letter: 'N/A', gpa: 0 })
  })

  it('calculates weighted course average correctly', () => {
    // 15% at 95%, 35% at 91% -> completed weight = 50%
    // sum = 15*95 + 35*91 = 1425 + 3185 = 4610
    // avg = 4610 / 50 = 92.2% (Letter: A-)
    const course = DEFAULT_COURSES[0]
    const res = calculateCourseAverage(course.assessments)
    assert.equal(res.completedWeight, 50)
    assert.equal(res.currentPercent, 92.2)
    assert.equal(res.letter, 'A-')
    assert.equal(res.gpa, 3.7)
  })

  it('handles empty assessments gracefully', () => {
    const res = calculateCourseAverage([])
    assert.equal(res.currentPercent, null)
    assert.equal(res.completedWeight, 0)
    assert.equal(res.letter, 'N/A')
  })

  it('calculates required score for target grade', () => {
    // In DEFAULT_COURSES[0]:
    // Earned weighted points: (95 * 15)/100 + (91 * 35)/100 = 14.25 + 31.85 = 46.1 points
    // Target 'A' min is 93 points. Remaining weight is 50% (20% + 30%).
    // Needed points = 93 - 46.1 = 46.9 points
    // Required avg % on remaining = (46.9 / 50) * 100 = 93.8%
    const course = DEFAULT_COURSES[0]
    const req = calculateRequiredScore(course.assessments, 'A')
    assert.ok(req)
    assert.equal(req.remainingWeight, 50)
    assert.equal(req.requiredAvgPercent, 93.8)
    assert.equal(req.achievable, true)
  })

  it('calculates cumulative GPA across courses', () => {
    // Course 1: 4 credits, GPA 3.7 -> points = 14.8
    // Course 2: 3 credits, completed: Lab 20% (88), Midterm 30% (85) -> (20*88 + 30*85)/50 = (1760 + 2550)/50 = 86.2% -> B (GPA 3.0) -> points = 9.0
    // Course 3: 3 credits, completed: 25% (98), 25% (94) -> 96% -> A (GPA 4.0) -> points = 12.0
    // Total credits = 4 + 3 + 3 = 10
    // Total grade points = 14.8 + 9.0 + 12.0 = 35.8
    // Cumulative GPA = 35.8 / 10 = 3.58 -> "Dean's List"
    const cum = calculateCumulativeGPA(DEFAULT_COURSES)
    assert.equal(cum.totalCredits, 10)
    assert.equal(cum.coursesGraded, 3)
    assert.equal(cum.gpa, 3.58)
    assert.equal(cum.standing, "Dean's List")
  })
})
