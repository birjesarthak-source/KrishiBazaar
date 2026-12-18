import api from './api';

export const voiceService = {
  lookupPrice: (crop) => api.get('/api/voice/price-lookup', { params: { crop } }),
  logCommand: (payload) => api.post('/api/voice/log', payload).catch(() => null),
};
