import api from './api';

export const adminService = {
  async getOverview() {
    const { data } = await api.get('/analytics/admin');
    return data.data;
  },
  async listRequests(params = {}) {
    const { data } = await api.get('/requests', { params });
    return data.data;
  },
  async verifyRequest(requestId, payload) {
    const { data } = await api.patch(`/requests/${requestId}/verify`, payload);
    return data.data.request;
  },
  async listUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data.data;
  },
  async updateUserStatus(id, accountStatus) {
    const { data } = await api.patch(`/admin/users/${id}/status`, { accountStatus });
    return data.data.user;
  },
  async listVolunteers(params = {}) {
    const { data } = await api.get('/volunteers', { params });
    return data.data;
  },
  async verifyVolunteer(id, volunteerStatus) {
    const { data } = await api.patch(`/volunteers/${id}/verify`, { volunteerStatus });
    return data.data.volunteer;
  },
  async getSmartDispatch(requestId = '') {
    const { data } = await api.get('/volunteers/smart-dispatch', {
      params: requestId ? { requestId } : {},
    });
    return data.data;
  },
  async assignVolunteer(payload) {
    const { data } = await api.post('/assignments', payload);
    return data.data.assignment;
  },
  async getResourceIntelligence() {
    const { data } = await api.get('/resources/intelligence');
    return data.data;
  },
  async getAiOverview() {
    const { data } = await api.get('/ai/overview');
    return data.data;
  },
  async getPredictions() {
    const { data } = await api.get('/analytics/predictions');
    return data.data;
  },
  async getSyncMonitor() {
    const { data } = await api.get('/sync/monitor');
    return data.data;
  },
  async getActivityLogs(params = {}) {
    const { data } = await api.get('/analytics/logs', { params });
    return data.data;
  },
  async publishAlert(payload) {
    const { data } = await api.post('/alerts', payload);
    return data.data.alert;
  },
  async deactivateAlert(alertId) {
    const { data } = await api.patch(`/alerts/${alertId}/deactivate`);
    return data.data.alert;
  },
};
