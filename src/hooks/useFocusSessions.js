import { useCallback } from 'react'
import useRemoteSeed from './useRemoteSeed.js'
import { focusApi } from '../api/focusApi.js'

const STORE_KEY = 'focusSessions'
const LS_KEY = 'student-hub:focus-sessions'
const LS_MIGRATED_KEY = 'student-hub:focus-sessions-seeded'

const normalizeForMigration = (session) => {
  const parsedMinutes = Number(session.durationMinutes)
  const durationMinutes = Number.isFinite(parsedMinutes)
    ? Math.min(600, Math.max(1, Math.round(parsedMinutes)))
    : 25

  return {
    id: session.id,
    mode: session.mode === 'break' ? 'break' : 'work',
    durationMinutes,
    title: (session.title && String(session.title).trim()) || 'Focus Study Sprint',
    learningTitle: session.learningTitle ?? null,
    linkedTaskId: session.linkedTaskId ?? null,
    linkedLearningId: session.linkedLearningId ?? null,
    completedAt: session.completedAt || new Date().toISOString(),
  }
}

export function useFocusSessions() {
  const remote = useRemoteSeed({
    key: STORE_KEY,
    list: focusApi.list,
    create: focusApi.create,
    update: focusApi.update,
    remove: focusApi.remove,
    storageKey: LS_KEY,
    markerKey: LS_MIGRATED_KEY,
    seed: [],
    normalize: normalizeForMigration,
  })

  const clearSessions = useCallback(async () => {
    await focusApi.clear()
    remote.setData([])
  }, [remote])

  return {
    sessions: remote.data,
    loading: remote.loading,
    error: remote.error,
    createSession: remote.createOne,
    updateSession: remote.updateOne,
    deleteSession: remote.deleteOne,
    clearSessions,
    refresh: remote.refresh,
    migrationFailures: remote.migrationFailures,
  }
}
