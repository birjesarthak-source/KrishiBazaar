import api from './api';

export const analyticsService = {
  getSupply: () => api.get('/api/analytics/supply'),
  getDemand: () => api.get('/api/analytics/demand'),
  getPrices: () => api.get('/api/analytics/prices'),
  getTrends: (crop) => api.get('/api/analytics/trends', { params: crop ? { crop } : {} }),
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
  getMarketIntelligence: (params) => api.get('/api/analytics/market/prices', { params }),
  getMarketCompare: (params) => api.get('/api/analytics/market/prices/compare', { params }),
  getMarketEstimates: (params) => api.get('/api/analytics/market/prices/estimates', { params }),
  getMarketSources: () => api.get('/api/analytics/market/prices/sources'),
  getMarketHistory: (params) => api.get('/api/analytics/market/prices/history', { params }),
  getMarketPrediction: (params) => api.get('/api/analytics/market/prices/predictions', { params }),
};
