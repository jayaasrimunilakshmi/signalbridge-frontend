import api from './api';

export const requestService = {
  async create(payload) {
    const { data } = await api.post('/requests', payload);
    return data.data.request;
  },
  async list(params = {}) {
    const { data } = await api.get('/requests', { params });
    return data.data;
  },
  async getById(requestId) {
    const { data } = await api.get(`/requests/${requestId}`);
    return data.data.request;
  },
  async update(requestId, payload) {
    const { data } = await api.patch(`/requests/${requestId}`, payload);
    return data.data.request;
  },
  async cancel(requestId) {
    const { data } = await api.post(`/requests/${requestId}/cancel`);
    return data.data.request;
  },
  async verify(requestId, payload) {
    const { data } = await api.patch(`/requests/${requestId}/verify`, payload);
    return data.data.request;
  },
  async acceptIncident(requestId, notes = '') {
    const { data } = await api.post(`/requests/${requestId}/accept`, { notes });
    return data.data;
  },
  async escalateIncident(requestId, payload = {}) {
    const { data } = await api.post(`/requests/${requestId}/escalate`, payload);
    return data.data;
  },
  async confirmResolved(requestId, notes = '') {
    const { data } = await api.post(`/requests/${requestId}/confirm-resolved`, { notes });
    return data.data.request;
  },
  async runEscalationSweep() {
    const { data } = await api.post('/requests/escalation-sweep');
    return data.data;
  },
  async runAiAnalysis(payload) {
    const { data } = await api.post('/ai/analyze', payload);
    return data.data.analysis;
  },
  async getAiOverview() {
    const { data } = await api.get('/ai/overview');
    return data.data;
  },
  async presignAttachment(requestId, fileMeta) {
    const { data } = await api.post(`/requests/${requestId}/attachments/presign`, fileMeta);
    return data.data;
  },
  async uploadLocalAttachment(requestId, payload) {
    const { data } = await api.post(`/requests/${requestId}/attachments/local-upload`, payload);
    return data.data;
  },
  async getAttachmentDownloadUrl(requestId, key) {
    const { data } = await api.get(`/requests/${requestId}/attachments/download`, {
      params: { key },
    });
    return data.data;
  },
};
