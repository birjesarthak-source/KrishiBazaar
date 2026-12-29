import api from './api';

export const authService = {
  registerFarmerJson: (payload) => api.post('/api/auth/register/farmer', payload),
  registerFarmerMultipart: (formData) =>
    api.post('/api/auth/register/farmer', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  syncSupabaseFarmer: (formData, accessToken) =>
    api.post('/api/auth/supabase/sync/farmer', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: `Bearer ${accessToken}`,
      },
    }),
  registerCustomer: (payload) => api.post('/api/auth/register/customer', payload),
  syncSupabaseCustomer: (payload, accessToken) =>
    api.post('/api/auth/supabase/sync/customer', payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }),
  getMe: (accessToken) =>
    api.get('/api/auth/me', accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined),
  login: (identifier, password) => api.post('/api/auth/login', { identifier, password }),
  registerWithEmailOtp: (payload) => api.post('/api/auth/register', payload),
  sendEmailOtp: (email, purpose = 'LOGIN') => api.post('/api/auth/send-otp', { email, purpose }),
  resendEmailOtp: (email, purpose = 'REGISTER') => api.post('/api/auth/resend-otp', { email, purpose }),
  verifyEmailOtp: (email, otp) => api.post('/api/auth/verify-otp', { email, otp }),
  forgotPassword: (payload) => api.post('/api/auth/forgot-password', payload),
  getPlatformStats: () => api.get('/api/auth/stats'),
};
