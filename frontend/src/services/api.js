import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('blen_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status || 0;
    const requestUrl = error.config?.url || '';

    if (status === 401 && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem('blen_token');
      localStorage.removeItem('blen_user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    let responseData = error.response?.data;
    if (
      responseData instanceof Blob &&
      responseData.type?.includes('application/json')
    ) {
      try {
        const text = await responseData.text();
        responseData = JSON.parse(text);
      } catch {
        responseData = null;
      }
    }

    const normalizedError = {
      status,
      message:
        responseData?.message ||
        error.message ||
        'An unexpected network error occurred',
      errors: responseData?.errors || null,
    };
    return Promise.reject(normalizedError);
  }
);

export default api;
