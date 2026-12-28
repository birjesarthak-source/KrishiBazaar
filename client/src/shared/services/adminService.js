import api from './api';

export const adminService = {
  getFarmers: () => api.get('/api/admin/farmers'),
  verifyFarmer: (id, notes) => api.patch(`/api/admin/farmers/${id}/verify`, { notes }),
  rejectFarmer: (id, notes) => api.patch(`/api/admin/farmers/${id}/reject`, { notes }),
};
