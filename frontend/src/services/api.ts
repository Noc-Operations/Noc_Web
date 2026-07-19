import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL;
const baseURL = configuredApiUrl
  ? configuredApiUrl.replace(/\/$/, '').replace(/\/api$/, '') + '/api'
  : '/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      delete api.defaults.headers.common['Authorization'];
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
