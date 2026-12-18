import api from './api';

export const analyticsService = {
  getSupply: () => api.get('/api/analytics/supply'),
  getDemand: () => api.get('/api/analytics/demand'),
  getPrices: () => api.get('/api/analytics/prices'),
  getTrends: (crop) => api.get('/api/analytics/trends', { params: crop ? { crop } : {} }),
  getRecommendations: (state, season) =>
    api.get('/api/analytics/recommendations', { params: { state, season } }),
  getMandiStatus: () => api.get('/api/analytics/mandi-status'),
  syncLiveMandi: (payload) => api.post('/api/analytics/sync-mandi', payload || {}),
};
