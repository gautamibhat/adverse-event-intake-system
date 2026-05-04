import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000' : undefined);

if (!baseURL) {
  throw new Error('VITE_API_URL is required outside development.');
}

let accessToken = '';
let sessionExpiredHandler = null;

const api = axios.create({
  baseURL,
  withCredentials: true
});

const refreshApi = axios.create({
  baseURL,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export function setAccessToken(token = '') {
  accessToken = token;
}

export function onSessionExpired(handler) {
  sessionExpiredHandler = handler;
}

function pickSessionExpiredMessage(error) {
  const msg = error?.response?.data?.message;
  return typeof msg === 'string' && msg.trim() ? msg : 'Your session has expired. Please log in again.';
}

function notifySessionExpired(error) {
  setAccessToken('');
  sessionExpiredHandler?.(pickSessionExpiredMessage(error));
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';
    const isAuthRequest = requestUrl.startsWith('/api/auth/');

    if (status !== 401 || originalRequest?._retry || isAuthRequest) {
      if (status === 401 && !isAuthRequest) {
        notifySessionExpired(error);
      }

      return Promise.reject(error);
    }

    originalRequest._retry = true;
    setAccessToken('');

    try {
      const sessionResponse = await refreshApi.get('/api/auth/me');
      const session = sessionResponse.data;

      if (!session?.authenticated || !session.accessToken) {
        notifySessionExpired(error);
        return Promise.reject(error);
      }

      setAccessToken(session.accessToken);
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${session.accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      notifySessionExpired(refreshError);
      return Promise.reject(error);
    }
  }
);

export default api;
