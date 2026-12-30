import api from './api';

export const rtcService = {
  extractOcr: (file, ocrText = '') => {
    const fd = new FormData();
    fd.append('file', file);
    if (ocrText) fd.append('ocrText', ocrText);
    return api.post('/api/rtc/extract', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  submitApplication: (payload) => api.post('/api/rtc/submit', payload),
  resubmitApplication: (payload) => api.post('/api/rtc/resubmit', payload),
  getMyStatus: () => api.get('/api/rtc/my'),
};
