import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Shared Axios instance configured with baseURL and automatic JWT Bearer header injection.
 */
const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kb_token');
  const existingAuth = config.headers?.get
    ? config.headers.get('Authorization')
    : (config.headers?.Authorization || config.headers?.authorization);
  if (token && !existingAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Unable to reach KrishiBazaar server.';
    return Promise.reject(new Error(message));
  }
);

export const FALLBACK_CROP_IMAGE =
  'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80';

export function resolveMediaUrl(url) {
  if (!url) return FALLBACK_CROP_IMAGE;
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
}

export default api;
