import api from './api';
import { syncPendingOfflineRequests } from '../offline/syncEngine';

export const syncService = {
  async validateRelayEnvelope(payload) {
    const { data } = await api.post('/relay/validate', { payload });
    return data.data;
  },
  async sendGatewayRelay(payload) {
    const { data } = await api.post('/relay/gateway', { payload, source: 'shelter_gateway' });
    return data.data;
  },
  async syncAllPending() {
    return syncPendingOfflineRequests();
  },
  async getSyncMonitor() {
    const { data } = await api.get('/sync/monitor');
    return data.data;
  },
  async getPublicAnalytics() {
    const { data } = await api.get('/analytics/public');
    return data.data;
  },
  async getAdminAnalytics() {
    const { data } = await api.get('/analytics/admin');
    return data.data;
  },
  async getActivityLogs(params = {}) {
    const { data } = await api.get('/analytics/logs', { params });
    return data.data;
  },
  async listVolunteers(params = {}) {
    const { data } = await api.get('/volunteers', { params });
    return data.data;
  },
  async verifyVolunteer(id, volunteerStatus) {
    const { data } = await api.patch(`/volunteers/${id}/verify`, { volunteerStatus });
    return data.data.volunteer;
  },
  async listAssignments(params = {}) {
    const { data } = await api.get('/assignments', { params });
    return data.data;
  },
  async createAssignment(payload) {
    const { data } = await api.post('/assignments', payload);
    return data.data.assignment;
  },
  async updateAssignmentStatus(assignmentId, payload) {
    const { data } = await api.patch(`/assignments/${assignmentId}/status`, payload);
    return data.data.assignment;
  },
  async listUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data.data;
  },
  async updateUserStatus(id, accountStatus) {
    const { data } = await api.patch(`/admin/users/${id}/status`, { accountStatus });
    return data.data.user;
  },
  async getSmartDispatch(requestId = '') {
    const { data } = await api.get('/volunteers/smart-dispatch', {
      params: requestId ? { requestId } : {},
    });
    return data.data;
  },
  async getPredictions() {
    const { data } = await api.get('/analytics/predictions');
    return data.data;
  },
  async listPublicAlerts(zone = '') {
    const { data } = await api.get('/alerts/public', {
      params: zone ? { zone } : {},
    });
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
  async listNotifications(params = {}) {
    const { data } = await api.get('/notifications', { params });
    return data.data;
  },
  async markNotificationDelivered(notificationId) {
    const { data } = await api.patch(`/notifications/${notificationId}/delivered`);
    return data.data.notification;
  },
  async acknowledgeNotification(notificationId) {
    const { data } = await api.patch(`/notifications/${notificationId}/acknowledge`);
    return data.data.notification;
  },
  async listNotificationsAudit(params = {}) {
    const { data } = await api.get('/notifications/audit', { params });
    return data.data;
  },
  async registerDevice(payload) {
    const { data } = await api.post('/devices/register', payload);
    return data.data.device;
  },
  async listShelterGateways() {
    const { data } = await api.get('/devices/gateways');
    return data.data;
  },
  async responderHeartbeat(payload = {}) {
    const { data } = await api.post('/devices/heartbeat', payload);
    return data.data;
  },
};
