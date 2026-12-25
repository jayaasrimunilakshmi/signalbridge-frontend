import api from './api';

export const citizenService = {
  async getDashboardSummary() {
    const { data } = await api.get('/requests/citizen-summary');
    return data.data;
  },
  async listMyRequests(params = {}) {
    const { data } = await api.get('/requests', { params });
    return data.data;
  },
  async createRequest(payload) {
    const { data } = await api.post('/requests', payload);
    return data.data.request;
  },
  async updateRequest(requestId, payload) {
    const { data } = await api.patch(`/requests/${requestId}`, payload);
    return data.data.request;
  },
  async cancelRequest(requestId) {
    const { data } = await api.post(`/requests/${requestId}/cancel`);
    return data.data.request;
  },
  async listAlerts(zone = '') {
    const { data } = await api.get('/alerts/public', { params: zone ? { zone } : {} });
    return data.data;
  },
};
