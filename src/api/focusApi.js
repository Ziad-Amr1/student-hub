import { apiClient } from './client.js'

export const focusApi = {
  list: () => apiClient.get('/focus-sessions'),
  create: (session) => apiClient.post('/focus-sessions', session),
  update: (id, patch) => apiClient.put(`/focus-sessions/${id}`, patch),
  remove: (id) => apiClient.delete(`/focus-sessions/${id}`),
  clear: () => apiClient.delete('/focus-sessions'),
}
