import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000' : undefined);

if (!baseURL) {
  throw new Error('VITE_API_BASE_URL is required outside development.');
}

let accessToken = '';

const api = axios.create({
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

export default api;
