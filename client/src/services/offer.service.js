import api from './api';

export const offerService = {
  create: (data) => api.post('/api/offers', data),
  getByRequest: (requestId) => api.get(`/api/offers/request/${requestId}`),
  getMy: (params) => api.get('/api/offers/my', { params }),
  accept: (id) => api.patch(`/api/offers/${id}/accept`),
  decline: (id) => api.patch(`/api/offers/${id}/decline`),
  withdraw: (id) => api.patch(`/api/offers/${id}/withdraw`)
};
