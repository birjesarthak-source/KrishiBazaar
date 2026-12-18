import api from './api';

export const farmerService = {
  getProfile: () => api.get('/api/farmers/me'),
  updateProfile: (payload) => api.put('/api/farmers/me', payload),
  getDashboard: () => api.get('/api/farmers/dashboard'),
  getMyCrops: () => api.get('/api/farmers/crops'),
  createCropJson: (payload) => api.post('/api/farmers/crops', payload),
  createCropMultipart: (formData) =>
    api.post('/api/farmers/crops', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateCrop: (id, payload) => api.put(`/api/farmers/crops/${id}`, payload),
  markCropSold: (id) => api.patch(`/api/farmers/crops/${id}/sold`),
  deleteCrop: (id) => api.delete(`/api/farmers/crops/${id}`),
  uploadDocument: (formData) =>
    api.post('/api/farmers/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getFarmerEnquiries: () => api.get('/api/farmers/enquiries'),
  updateEnquiryStatus: (id, payload) => api.patch(`/api/enquiries/${id}/status`, payload),
  getFarmerOrders: () => api.get('/api/farmers/orders'),
  updateOrderStatus: (id, status) => api.patch(`/api/orders/${id}/status`, { status }),
};
