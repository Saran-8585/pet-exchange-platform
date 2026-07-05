import api from './api';

export const petService = {
  create: (data) => api.post('/api/pets', data),
  getMy: () => api.get('/api/pets/my'),
  getById: (id) => api.get(`/api/pets/${id}`),
  update: (id, data) => api.put(`/api/pets/${id}`, data),
  delete: (id) => api.delete(`/api/pets/${id}`),
  uploadPhotos: (id, formData) => api.post(`/api/pets/${id}/photos`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};
