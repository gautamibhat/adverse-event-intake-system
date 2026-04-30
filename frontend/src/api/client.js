import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000' : undefined);

if (!baseURL) {
  throw new Error('VITE_API_BASE_URL is required outside development.');
}

const api = axios.create({
  baseURL,
  headers: {
    'x-user-role': 'consumer'
  }
});

export default api;
