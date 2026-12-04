let maintenanceMode = false

export function setMaintenance(active) {
  maintenanceMode = Boolean(active)
}

export function isMaintenance() {
  return maintenanceMode
}

export function maintenanceMiddleware(req, res, next) {
  if (!maintenanceMode || req.path === '/api/health') {
    return next()
  }
  return res.status(503).json({
    success: false,
    message: 'Restore in progress. Please retry in a moment.',
  })
}
