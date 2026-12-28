import axios from 'axios';

// On your computer .env.development names the local server. Online, the server answers on the shop's own address.
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_URL
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('aurum_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export default api;