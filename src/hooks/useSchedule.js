import useRemoteSeed from './useRemoteSeed.js'
import { scheduleApi } from '../api/scheduleApi.js'
import { DEFAULT_SCHEDULE } from '../utils/schedule.js'

const STORE_KEY = 'schedule'
const LS_KEY = 'student-hub:class-schedule'
const LS_MIGRATED_KEY = 'student-hub:class-schedule-seeded'

const VALID_TYPES = new Set(['lecture', 'lab', 'tutorial', 'seminar', 'exam'])
const VALID_COLORS = new Set(['blue', 'emerald', 'purple', 'amber', 'rose'])

const normalizeForMigration = (cls) => ({
  id: cls.id,
  title: cls.title,
  day: cls.day || 'monday',
  startTime: cls.startTime || '09:00',
  endTime: cls.endTime || '10:00',
  location: cls.location ?? null,
  instructor: cls.instructor ?? null,
  type: VALID_TYPES.has(cls.type) ? cls.type : 'lecture',
  color: VALID_COLORS.has(cls.color) ? cls.color : 'blue',
  learningId: cls.learningId ?? null,
})

export function useSchedule() {
  const remote = useRemoteSeed({
    key: STORE_KEY,
    list: scheduleApi.list,
    create: scheduleApi.create,
    update: scheduleApi.update,
    remove: scheduleApi.remove,
    storageKey: LS_KEY,
    markerKey: LS_MIGRATED_KEY,
    seed: [...DEFAULT_SCHEDULE],
    normalize: normalizeForMigration,
  })

  return {
    classes: remote.data,
    loading: remote.loading,
    error: remote.error,
    createClass: remote.createOne,
    updateClass: remote.updateOne,
    deleteClass: remote.deleteOne,
    refresh: remote.refresh,
    migrationFailures: remote.migrationFailures,
  }
}
