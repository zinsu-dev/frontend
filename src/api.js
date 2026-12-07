import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV
    ? 'http://127.0.0.1:8000'
    : 'https://cdi-backend-beta.vercel.app');
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: false,
});

// Token handling
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 200 OK with error in body
api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.error) {
      return Promise.reject(new Error(response.data.error));
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// AUTH
export const signup = (data) => api.post('/auth/signup', data);
export const login = (data) => api.post('/auth/login', data);
export const getGoogleUrl = () => api.get('/auth/google/url');
export const getUser = () => api.get('/auth/user');
export const logout = () => api.post('/auth/logout');

// GOOGLE OAUTH
export const googleCallback = (code) => api.get(`/auth/google/callback?code=${code}`);

// Let the browser set the multipart boundary for FormData requests.
export const uploadImage = (formData) => api.post('/detection/upload', formData);

// CHAT
export const sendChat = (data) => api.post('/chat', data);

// HISTORY
export const getHistory = () => api.get('/history');
export const getChatSession = (sessionId) =>
  api.get(`/history/${encodeURIComponent(sessionId)}`);

// PROFILE
export const getProfile = () => api.get('/profile');
export const updateProfile = (data) => api.post('/profile/update', data);
export const updateProfileImage = (formData) => api.post('/profile/image', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
