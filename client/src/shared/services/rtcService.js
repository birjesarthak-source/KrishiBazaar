import api from './api';

export const rtcService = {
  submitApplication: (payload) => api.post('/api/rtc/submit', payload),
  resubmitApplication: (payload) => api.post('/api/rtc/resubmit', payload),
  getMyStatus: () => api.get('/api/rtc/my'),
};
