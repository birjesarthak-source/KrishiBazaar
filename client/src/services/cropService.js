import api from './api';

export const cropService = {
  getAllCrops: () => api.get('/api/crops'),
  getCategories: () => api.get('/api/crops/categories'),
  getCropById: (id) => api.get(`/api/crops/${id}`),
  searchCrops: (params) => api.get('/api/crops/search', { params }),
  getNearbyCrops: (lat, lng, radiusKm = 150) =>
    api.get('/api/crops/nearby', { params: { lat, lng, radiusKm } }),
};
