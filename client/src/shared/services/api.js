import axios from 'axios';
import { getCurrentSupabaseAccessToken } from '../../supabase/supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Shared Axios instance configured with baseURL and automatic Bearer token injection.
 * Uses the active Supabase Auth access token when signed in via Email OTP,
 * falling back to the local JWT token for legacy password-based accounts.
 */
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  if (!config.headers.Authorization) {
    let token = localStorage.getItem('kb_token');
    const savedUserRaw = localStorage.getItem('kb_user');
    if (savedUserRaw) {
      try {
        const savedUser = JSON.parse(savedUserRaw);
        if (savedUser?.authProvider === 'SUPABASE') {
          const supaToken = await getCurrentSupabaseAccessToken();
          if (supaToken) {
            token = supaToken;
            localStorage.setItem('kb_token', supaToken);
          }
        }
      } catch {
        // Ignore malformed localStorage entries
      }
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error?.response?.status === 401 && localStorage.getItem('kb_token')) {
      window.dispatchEvent(new CustomEvent('kb-session-expired'));
    }
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Unable to reach KrishiBazaar server.';
    return Promise.reject(new Error(message));
  }
);

export const FALLBACK_CROP_IMAGE =
  'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80';

const LEGACY_DEMO_UNSPLASH_IDS = [
  'photo-1618512495648-f9048f6e637d',
  'photo-1592924357228-91a4daadcfea',
  'photo-1553279768-865429fa0078',
  'photo-1586201375761-83865001e31c',
  'photo-1574323347407-f5e1ad6d020b',
  'photo-1589927986089-35812388d1f4',
  'photo-1474979266404-7eaacbcd87c5',
  'photo-1537640538966-79f369143f8f',
  'photo-1540420773420-3366772f4999',
];

const CROP_IMAGE_MAP = [
  ['red onion', '/images/crops/red-onion.jpg'],
  ['onion', '/images/crops/red-onion.jpg'],
  ['tomato', '/images/crops/tomato.jpg'],
  ['mango', '/images/crops/alphonso-mango.jpg'],
  ['basmati', '/images/crops/basmati-rice.jpg'],
  ['rice', '/images/crops/basmati-rice.jpg'],
  ['wheat', '/images/crops/wheat.jpg'],
  ['groundnut', '/images/crops/groundnut.jpg'],
  ['peanut', '/images/crops/groundnut.jpg'],
  ['mustard oil', '/images/crops/mustard-oil.jpg'],
  ['thomson', '/images/crops/green-grapes.jpg'],
  ['green grape', '/images/crops/green-grapes.jpg'],
  ['soyabean', '/images/crops/soyabean-seeds.jpg'],
  ['soybean', '/images/crops/soyabean-seeds.jpg'],
];

export function getCropImageByName(cropName) {
  const lower = (cropName || '').toLowerCase();
  const match = CROP_IMAGE_MAP.find(([keyword]) => lower.includes(keyword));
  return match ? match[1] : FALLBACK_CROP_IMAGE;
}

export function resolveMediaUrl(url, cropName) {
  const mappedCropImage = cropName ? getCropImageByName(cropName) : FALLBACK_CROP_IMAGE;
  if (!url) return mappedCropImage;
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  if (
    cropName &&
    mappedCropImage !== FALLBACK_CROP_IMAGE &&
    LEGACY_DEMO_UNSPLASH_IDS.some((id) => url.includes(id))
  ) {
    return mappedCropImage;
  }
  return url;
}

export default api;
