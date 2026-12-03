import * as FocusSession from '../models/FocusSession.js'
import { ApiError } from '../utils/ApiError.js'

export function listFocusSessions(req, res) {
  const sessions = FocusSession.findAll()
  res.status(200).json({ success: true, count: sessions.length, data: sessions })
}

export function createFocusSession(req, res) {
  const created = FocusSession.create(req.body)
  res.status(201).json({ success: true, data: created })
}

export function updateFocusSession(req, res, next) {
  const updated = FocusSession.update(req.params.id, req.body)
  if (!updated) {
    return next(new ApiError(404, `Focus session with id '${req.params.id}' was not found.`))
  }
  res.status(200).json({ success: true, data: updated })
}

export function deleteFocusSession(req, res, next) {
  const deleted = FocusSession.remove(req.params.id)
  if (!deleted) {
    return next(new ApiError(404, `Focus session with id '${req.params.id}' was not found.`))
  }
  res.status(200).json({ success: true, message: 'Focus session deleted successfully.' })
}

export function clearFocusSessions(req, res) {
  const count = FocusSession.removeAll()
  res.status(200).json({ success: true, count })
}
