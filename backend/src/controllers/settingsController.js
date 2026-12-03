import * as Settings from '../models/Settings.js'

export function getSettings(req, res) {
  const settings = Settings.get()
  res.status(200).json({ success: true, data: settings })
}

export function upsertSettings(req, res) {
  const settings = Settings.upsert(req.body)
  res.status(200).json({ success: true, data: settings })
}
