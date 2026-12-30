import api from './api';

export const analyticsService = {
  getSupply: () => api.get('/api/analytics/supply'),
  getDemand: () => api.get('/api/analytics/demand'),
  getPrices: (district) =>
    api.get('/api/analytics/prices', {
      params: district ? { district } : {},
    }),
  getTrends: (crop, district, days = 30) =>
    api.get('/api/analytics/trends', {
      params: {
        crop: crop || undefined,
        district: district || undefined,
        days: days || 30,
      },
    }),
  getRecommendations: (state, season, district) =>
    api.get('/api/analytics/recommendations', {
      params: {
        state: state || undefined,
        season: season || undefined,
        district: district || undefined,
      },
    }),
  getWeather: (district) =>
    api.get('/api/analytics/weather', {
      params: district ? { district } : {},
    }),
  getInsights: (district) =>
    api.get('/api/analytics/insights', {
      params: district ? { district } : {},
    }),
  getMandiStatus: () => api.get('/api/analytics/mandi-status'),
  syncLiveMandi: (payload) => api.post('/api/analytics/sync-mandi', payload || {}),
  syncCoreMandi: (payload) => api.post('/api/analytics/sync-core', payload || {}),
};
