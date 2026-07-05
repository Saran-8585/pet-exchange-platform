import api from './api';

export const reviewService = {
  create: (data) => api.post('/api/reviews', data),
  getUserReviews: (userId, params) => api.get(`/api/reviews/user/${userId}`, { params }),
  getExchangeReviews: (exchangeId) => api.get(`/api/reviews/exchange/${exchangeId}`)
};
