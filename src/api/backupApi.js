import { apiClient } from './client.js'

export const backupApi = {
  list: () => apiClient.get('/backups'),
  create: (note) => apiClient.post('/backups', note ? { note } : {}),
  remove: (id) => apiClient.delete(`/backups/${encodeURIComponent(id)}`),
  downloadUrl: (id) => `${apiClient.baseUrl}/backups/${encodeURIComponent(id)}/download`,
  validateFile: (file) =>
    apiClient.postRaw('/backups/restore/validate', {
      headers: { 'Content-Type': 'application/zip' },
      body: file,
    }),
  validateStored: (id) => apiClient.post(`/backups/${encodeURIComponent(id)}/validate`, {}),
  apply: (opId, body) => apiClient.post(`/backups/restore/${encodeURIComponent(opId)}/apply`, body),
  cancel: (opId) => apiClient.delete(`/backups/restore/${encodeURIComponent(opId)}`),
}
