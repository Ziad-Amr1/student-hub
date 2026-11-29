import { useState, useEffect, useRef, useMemo } from 'react'
import PageHeader from '../components/layout/PageHeader'
import TimerDisplay from './focus/TimerDisplay'
import SessionConnector from './focus/SessionConnector'
import FocusStatsCards from './focus/FocusStatsCards'
import RecentFocusSessions from './focus/RecentFocusSessions'
import { useTasks } from '../hooks/useTasks'
import { useLearning } from '../hooks/useLearning'
import { FOCUS_PRESETS, minutesToStudyHours, deriveFocusStats } from '../utils/focus'
import { playGentleChime } from '../utils/audio'

const STORAGE_KEY = 'student-hub:focus-sessions'

export default function Focus() {
  const { tasks, updateTask } = useTasks()
  const { learning, updateLearning } = useLearning()

  const [selectedPreset, setSelectedPreset] = useState(FOCUS_PRESETS[0])
  const [mode, setMode] = useState('work') // 'work' | 'break'
  const [timeLeft, setTimeLeft] = useState(FOCUS_PRESETS[0].workMinutes * 60)
  const [isRunning, setIsRunning] = useState(false)

  // Context connections
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [selectedLearningId, setSelectedLearningId] = useState(null)
  const [autoLogHours, setAutoLogHours] = useState(true)

  // Session history
  const [sessions, setSessions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Timer interval ref
  const timerRef = useRef(null)

  const totalDuration = mode === 'work' 
    ? selectedPreset.workMinutes * 60 
    : selectedPreset.breakMinutes * 60

  // Timer Tick Engine
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            handleSessionComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(timerRef.current)
    }

    return () => clearInterval(timerRef.current)
  }, [isRunning, mode, selectedPreset, selectedLearningId, autoLogHours])

  // Handle Session Completion
  const handleSessionComplete = async () => {
    setIsRunning(false)
    playGentleChime()

    if (mode === 'work') {
      const nowIso = new Date().toISOString()
      const linkedTask = tasks.find((t) => t.id === selectedTaskId)
      const linkedSpace = learning.find((l) => l.id === selectedLearningId)

      const newSession = {
        id: `sess-${Date.now()}`,
        durationMinutes: selectedPreset.workMinutes,
        mode: 'work',
        completedAt: nowIso,
        title: linkedTask ? linkedTask.title : linkedSpace ? linkedSpace.title : 'Focus Study Sprint',
        learningTitle: linkedSpace ? linkedSpace.title : null,
        linkedTaskId: selectedTaskId,
        linkedLearningId: selectedLearningId,
      }

      const nextSessions = [newSession, ...sessions]
      setSessions(nextSessions)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSessions))
      } catch { /* ignore */ }

      // Auto-log completed hours to the linked Learning space
      if (linkedSpace && autoLogHours) {
        const addedHours = minutesToStudyHours(selectedPreset.workMinutes)
        const currentCompleted = Number(linkedSpace.completedHours) || 0
        const nextCompletedHours = Math.round((currentCompleted + addedHours) * 10) / 10
        
        let nextProgress = linkedSpace.progress || 0
        if (typeof linkedSpace.targetHours === 'number' && linkedSpace.targetHours > 0) {
          nextProgress = Math.min(100, Math.round((nextCompletedHours / linkedSpace.targetHours) * 100))
        }

        const nextStatus = nextProgress >= 100 ? 'completed' : 'in-progress'
        await updateLearning(linkedSpace.id, {
          completedHours: nextCompletedHours,
          progress: nextProgress,
          status: nextStatus,
        })
      }

      // Transition to break
      setMode('break')
      setTimeLeft(selectedPreset.breakMinutes * 60)
    } else {
      // Transition back to work
      setMode('work')
      setTimeLeft(selectedPreset.workMinutes * 60)
    }
  }

  const handleSelectPreset = (preset) => {
    setSelectedPreset(preset)
    setMode('work')
    setTimeLeft(preset.workMinutes * 60)
    setIsRunning(false)
  }

  const handleToggleStart = () => {
    setIsRunning((prev) => !prev)
  }

  const handleReset = () => {
    setIsRunning(false)
    setTimeLeft(mode === 'work' ? selectedPreset.workMinutes * 60 : selectedPreset.breakMinutes * 60)
  }

  const handleSkip = () => {
    setIsRunning(false)
    if (mode === 'work') {
      setMode('break')
      setTimeLeft(selectedPreset.breakMinutes * 60)
    } else {
      setMode('work')
      setTimeLeft(selectedPreset.workMinutes * 60)
    }
  }

  const handleClearHistory = () => {
    setSessions([])
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch { /* ignore */ }
  }

  const stats = useMemo(() => deriveFocusStats(sessions), [sessions])

  return (
    <div className="flex flex-col gap-(--layout-section-gap)">
      <PageHeader
        title="Pomodoro Study Timer"
        description="Build deep work momentum with focused study sprints linked directly to your courses."
      />

      {/* Aggregate Stats */}
      <FocusStatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Clock */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <TimerDisplay
            mode={mode}
            timeLeft={timeLeft}
            totalDuration={totalDuration}
            isRunning={isRunning}
            selectedPreset={selectedPreset}
            onSelectPreset={handleSelectPreset}
            onToggleStart={handleToggleStart}
            onReset={handleReset}
            onSkip={handleSkip}
          />
        </div>

        {/* Side Panel: Context Connector & History */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <SessionConnector
            tasks={tasks}
            learning={learning}
            selectedTaskId={selectedTaskId}
            onSelectTaskId={setSelectedTaskId}
            selectedLearningId={selectedLearningId}
            onSelectLearningId={setSelectedLearningId}
            autoLogHours={autoLogHours}
            onToggleAutoLogHours={setAutoLogHours}
            sessionMinutes={selectedPreset.workMinutes}
          />

          <RecentFocusSessions
            sessions={sessions}
            onClearHistory={handleClearHistory}
          />
        </div>
      </div>
    </div>
  )
}
