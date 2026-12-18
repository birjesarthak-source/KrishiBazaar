const API_BASE = import.meta.env.VITE_API_URL || '';

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.detail || data?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data;
}

export function resolveImageUrl(url) {
  if (!url) {
    return 'https://images.unsplash.com/photo-1595974482597-4f82c4e0ddc8?auto=format&fit=crop&w=900&q=80';
  }
  if (url.startsWith('/uploads/')) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export const FALLBACK_CROP_IMAGE =
  'https://images.unsplash.com/photo-1595974482597-4f82c4e0ddc8?auto=format&fit=crop&w=900&q=80';

export const CROP_IMAGE_PRESETS = [
  {
    label: 'Fresh Vegetables',
    url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Orchard Fruits',
    url: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Golden Grains',
    url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
  },
  {
    label: 'Oils & Seeds',
    url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80',
  },
];
