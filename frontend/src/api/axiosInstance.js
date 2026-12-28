import axios from 'axios';

let onUnauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
};

const resolveApiBaseUrl = () => {
  const configured = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (configured) {
    if (!/^https?:\/\//i.test(configured)) {
      throw new Error('Invalid VITE_API_URL: must start with http:// or https://');
    }
    return configured;
  }

  // Local development fallback only — never silently point production builds to localhost
  if (import.meta.env.DEV) {
    return 'http://localhost:5000/api';
  }

  throw new Error(
    'Production configuration error: VITE_API_URL must be set to your deployed backend API URL.'
  );
};

const axiosInstance = axios.create({
  baseURL: resolveApiBaseUrl(),
});

// Attach JWT to every request (supports both persistent localStorage and tab sessionStorage)
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Centralized 401 handling for expired/invalid sessions
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthRoute && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
