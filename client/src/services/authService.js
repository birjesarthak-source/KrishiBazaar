import api from './api';

export const authService = {
  registerFarmerJson: (payload) => api.post('/api/auth/register/farmer', payload),
  registerFarmerMultipart: (formData) =>
    api.post('/api/auth/register/farmer', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  registerCustomer: (payload) => api.post('/api/auth/register/customer', payload),
  login: (identifier, password) => api.post('/api/auth/login', { identifier, password }),
  forgotPassword: (payload) => api.post('/api/auth/forgot-password', payload),
  getPlatformStats: () => api.get('/api/auth/stats'),
};
