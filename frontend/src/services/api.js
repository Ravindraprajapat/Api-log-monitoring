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

export const mlService = {
  getAllHealthScores: () => api.get('/ml/health-scores'),
  getAnomalies: (apiId) => api.get(`/ml/anomalies/${apiId}`),
  getForecast: (apiId) => api.get(`/ml/forecast/${apiId}`),
  getHealthScore: (apiId) => api.get(`/ml/health-score/${apiId}`),
  getClusters: (apiId) => api.get(`/ml/clusters/${apiId}`),
  getFlow: (apiId) => api.get(`/ml/flow/${apiId}`),
  getFlowHistory: (apiId) => api.get(`/ml/flow-history/${apiId}`),
  getStageStats: (apiId) => api.get(`/ml/stage-stats/${apiId}`),
  getPrediction: (apiId) => api.get(`/ml/predict/${apiId}`),
  nlSearch: (query, apiId) => api.post('/ml/nl-search', { query, apiId }),
  getFixCode: (apiId, clusterType) => api.post('/ml/fix-code', { apiId, clusterType }),
  getWeeklyReport: () => api.get('/ml/weekly-report'),
};

export default api;
