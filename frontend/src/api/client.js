import axios from 'axios';

export const TOKEN_KEY = 'aquawatch_token';
export const USER_KEY = 'aquawatch_user';

const DEFAULT_API_URL = 'http://localhost:5000/api';

const normalizeApiBaseUrl = (value) => {
  const trimmed = String(value || '')
    .trim()
    .replace(/\/+$/, '');

  if (!trimmed) return DEFAULT_API_URL;

  // Accept either the backend origin or the full /api base URL.
  const withoutApiSuffix = trimmed.replace(/\/api$/i, '');
  return `${withoutApiSuffix}/api`;
};

const API_BASE_URL = normalizeApiBaseUrl(
  import.meta.env.VITE_API_URL || DEFAULT_API_URL
);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  if (!error?.response) {
    if (error?.code === 'ERR_NETWORK') {
      return 'Cannot reach the AquaWatch server. Make sure the backend is running.';
    }
    return error?.message || fallback;
  }

  const data = error.response.data;

  if (Array.isArray(data?.details) && data.details.length > 0) {
    return data.details.map((item) => item.message).join(', ');
  }

  return data?.message || fallback;
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.patch('/auth/profile', payload),
  logout: () => api.post('/auth/logout'),
};

export const complaintApi = {
  create: (payload) => api.post('/complaints', payload),
  mine: (params) => api.get('/complaints/my', { params }),
  all: (params) => api.get('/complaints', { params }),
  byId: (id) => api.get(`/complaints/${id}`),
  track: (trackingId) => api.get(`/complaints/track/${trackingId}`),
  updateStatus: (id, payload) =>
    api.patch(`/complaints/${id}/status`, payload),
  updatePriority: (id, payload) =>
    api.patch(`/complaints/${id}/priority`, payload),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const analyticsApi = {
  get: () => api.get('/analytics'),
  intelligent: () => api.get('/analytics/intelligent'),
  waterPulse: (params) => api.get('/analytics/water-pulse', { params }),
};

export const announcementApi = {
  list: (params) => api.get('/announcements', { params }),
  create: (payload) => api.post('/announcements', payload),
  areas: () => api.get('/announcements/areas'),
};

export default api;
