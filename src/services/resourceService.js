import api from './api';

export const resourceService = {
  async listPublic(params = {}) {
    const { data } = await api.get('/resources/public', { params });
    return data;
  },
  async listAll(params = {}) {
    const { data } = await api.get('/resources', { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/resources', payload);
    return data.data.resource;
  },
  async update(resourceId, payload) {
    const { data } = await api.patch(`/resources/${resourceId}`, payload);
    return data.data.resource;
  },
  async verify(resourceId, verificationStatus) {
    const { data } = await api.patch(`/resources/${resourceId}/verify`, { verificationStatus });
    return data.data.resource;
  },
  async getPublicVolunteerSummary() {
    const { data } = await api.get('/volunteers/public-summary');
    return data.data;
  },
  async getIntelligence() {
    const { data } = await api.get('/resources/intelligence');
    return data.data;
  },
};
