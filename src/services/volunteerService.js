import api from './api';

export const volunteerService = {
  async getDashboard() {
    const { data } = await api.get('/volunteers/dashboard');
    return data.data;
  },
  async listAssignments(params = {}) {
    const { data } = await api.get('/assignments', { params });
    return data.data;
  },
  async updateAssignmentStatus(assignmentId, payload) {
    const { data } = await api.patch(`/assignments/${assignmentId}/status`, payload);
    return data.data.assignment;
  },
  async listAvailableRequests(params = {}) {
    const { data } = await api.get('/requests', { params });
    return data.data;
  },
  async acceptIncident(requestId, notes = '') {
    const { data } = await api.post(`/requests/${requestId}/accept`, { notes });
    return data.data;
  },
  async listResources(params = {}) {
    const { data } = await api.get('/resources', { params });
    return data.data;
  },
  async submitResource(payload) {
    const { data } = await api.post('/resources', payload);
    return data.data.resource;
  },
  async updateAvailability(payload) {
    const { data } = await api.patch('/users/profile', payload);
    return data.data.user;
  },
};
