import api from './api';

export const customerService = {
  getProfile: () => api.get('/api/customers/me'),
  updateProfile: (payload) => api.put('/api/customers/me', payload),
  getFavourites: () => api.get('/api/customers/favourites'),
  toggleFavourite: (cropId) => api.post(`/api/customers/favourites/${cropId}`),
  createEnquiry: (payload) => api.post('/api/enquiries', payload),
  getEnquiries: () => api.get('/api/customers/enquiries'),
  createOrder: (payload) => api.post('/api/orders', payload),
  getOrders: () => api.get('/api/customers/orders'),
  cancelOrder: (id) => api.patch(`/api/orders/${id}/status`, { status: 'CANCELLED' }),
};
