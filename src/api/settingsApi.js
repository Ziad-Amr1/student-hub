import { apiClient } from './client.js'

export const settingsApi = {
  get: () => apiClient.get('/settings'),
  update: (settings) => apiClient.put('/settings', settings),
}
