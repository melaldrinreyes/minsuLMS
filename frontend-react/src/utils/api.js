import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

/**
 * Create axios instance with default config
 */
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Add auth token to requests
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Handle response errors
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Generic API request function
 * @param {string} method - HTTP method
 * @param {string} url - API endpoint
 * @param {Object} data - Request data
 * @param {Object} config - Additional axios config
 */
export const apiRequest = async (method, url, data = null, config = {}) => {
  try {
    const response = await api({
      method,
      url,
      data,
      ...config,
    });
    return response.data;
  } catch (error) {
    console.error(`API ${method.toUpperCase()} ${url} error:`, error);
    throw error;
  }
};

/**
 * GET request
 */
export const apiGet = (url, config = {}) => apiRequest('get', url, null, config);

/**
 * POST request
 */
export const apiPost = (url, data, config = {}) => apiRequest('post', url, data, config);

/**
 * PUT request
 */
export const apiPut = (url, data, config = {}) => apiRequest('put', url, data, config);

/**
 * PATCH request
 */
export const apiPatch = (url, data, config = {}) => apiRequest('patch', url, data, config);

/**
 * DELETE request
 */
export const apiDelete = (url, config = {}) => apiRequest('delete', url, null, config);

/**
 * Upload file with FormData
 */
export const apiUpload = async (url, file, additionalData = {}, onProgress = null) => {
  const formData = new FormData();
  formData.append('file', file);
  
  Object.keys(additionalData).forEach(key => {
    formData.append(key, additionalData[key]);
  });

  const config = {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  };

  if (onProgress) {
    config.onUploadProgress = (progressEvent) => {
      const percentCompleted = Math.round(
        (progressEvent.loaded * 100) / progressEvent.total
      );
      onProgress(percentCompleted);
    };
  }

  return apiRequest('post', url, formData, config);
};

/**
 * Handle API errors with user-friendly messages
 */
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return defaultMessage;
};

export default api;
