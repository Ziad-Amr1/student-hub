import * as ScheduleClass from '../models/ScheduleClass.js'
import { ApiError } from '../utils/ApiError.js'

export function listClasses(req, res) {
  const classes = ScheduleClass.findAll()
  res.status(200).json({ success: true, count: classes.length, data: classes })
}

export function createClass(req, res) {
  const created = ScheduleClass.create(req.body)
  res.status(201).json({ success: true, data: created })
}

export function updateClass(req, res, next) {
  const updated = ScheduleClass.update(req.params.id, req.body)
  if (!updated) {
    return next(new ApiError(404, `Schedule class with id '${req.params.id}' was not found.`))
  }
  res.status(200).json({ success: true, data: updated })
}

export function deleteClass(req, res, next) {
  const deleted = ScheduleClass.remove(req.params.id)
  if (!deleted) {
    return next(new ApiError(404, `Schedule class with id '${req.params.id}' was not found.`))
  }
  res.status(200).json({ success: true, message: 'Schedule class deleted successfully.' })
}
