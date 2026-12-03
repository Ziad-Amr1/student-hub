import { apiClient } from './client.js'

export const scheduleApi = {
  list: () => apiClient.get('/schedule'),
  create: (scheduleClass) => apiClient.post('/schedule', scheduleClass),
  update: (id, patch) => apiClient.put(`/schedule/${id}`, patch),
  remove: (id) => apiClient.delete(`/schedule/${id}`),
}
