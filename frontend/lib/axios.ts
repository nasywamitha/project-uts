import axios from 'axios';
import { getApiBaseUrl, getAuthToken, handleAuthErrorStatus } from './api';

export const api = axios.create({
  baseURL: getApiBaseUrl(),
});

api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl();
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;
    if (status === 401 || status === 403) {
      handleAuthErrorStatus(status, message);
    }
    return Promise.reject(error);
  }
);
