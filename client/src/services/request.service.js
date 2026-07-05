import api from './api';

export const requestService = {
  create: (data) => api.post('/api/requests', data),
  list: (params) => api.get('/api/requests', { params }),
  getMy: (params) => api.get('/api/requests/my', { params }),
  getById: (id) => api.get(`/api/requests/${id}`),
  update: (id, data) => api.put(`/api/requests/${id}`, data),
  cancel: (id) => api.patch(`/api/requests/${id}/cancel`),
  complete: (id) => api.patch(`/api/requests/${id}/complete`)
};
