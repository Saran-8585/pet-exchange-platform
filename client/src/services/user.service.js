import api from './api';

export const userService = {
  getMe: () => api.get('/api/users/me'),
  updateMe: (data) => api.put('/api/users/me', data),
  uploadPhoto: (formData) => api.patch('/api/users/me/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteMe: () => api.delete('/api/users/me'),
  getPublicProfile: (id) => api.get(`/api/users/${id}`),
  getUserReviews: (id, params) => api.get(`/api/users/${id}/reviews`, { params }),
  getUserPets: (id) => api.get(`/api/users/${id}/pets`)
};
