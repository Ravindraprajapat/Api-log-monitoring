import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const apiService = {
  getAll: () => api.get('/services'),
  create: (data) => api.post('/services', data),
  update: (id, data) => api.put(`/services/${id}`, data),
  delete: (id) => api.delete(`/services/${id}`),
  toggle: (id) => api.patch(`/services/${id}/toggle`),
};

export const logService = {
  getAll: (params) => api.get('/logs', { params }),
  getByApi: (id) => api.get(`/logs/${id}`),
};

export const alertService = {
  getAll: (params) => api.get('/alerts', { params }),
  resolve: (id) => api.patch(`/alerts/${id}/resolve`),
};

export const aiService = {
  getAll: (params) => api.get('/ai', { params }),
  analyze: (apiId) => api.post('/ai/analyze', { apiId }),
};

export default api;
