import api from './api';

export const adminService = {
  getFarmers: () => api.get('/api/admin/farmers'),
  verifyFarmer: (id, notes) => api.patch(`/api/admin/farmers/${id}/verify`, { notes }),
  rejectFarmer: (id, notes) => api.patch(`/api/admin/farmers/${id}/reject`, { notes }),
  getRtcApplications: (status = 'ALL') =>
    api.get('/api/admin/rtc/applications', {
      params: status && status !== 'ALL' ? { status } : {},
    }),
  getRtcApplicationDetails: (id) => api.get(`/api/admin/rtc/applications/${id}`),
  extractRtcOcr: (id, ocrText = '') =>
    api.post(`/api/admin/rtc/applications/${id}/extract`, { ocrText }),
  approveRtc: (id, comments = '', verifiedFields = null) =>
    api.patch(`/api/admin/rtc/applications/${id}/approve`, { comments, verifiedFields }),
  rejectRtc: (id, rejectionReason, comments = '') =>
    api.patch(`/api/admin/rtc/applications/${id}/reject`, { rejectionReason, comments }),
};
