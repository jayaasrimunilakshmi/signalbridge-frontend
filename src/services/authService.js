import api, { ensureCsrfToken } from './api';

export const authService = {
  async initCsrf() {
    return ensureCsrfToken();
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async verifyEmail(token) {
    const { data } = await api.post('/auth/verify-email', { token });
    return data;
  },
  async resendVerification(email) {
    const { data } = await api.post('/auth/resend-verification', { email });
    return data;
  },
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  async forgotPassword(email) {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
  async resetPassword(payload) {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async getSession() {
    const { data } = await api.get('/auth/session');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.patch('/users/profile', payload);
    return data;
  },
  async changePassword(payload) {
    const { data } = await api.post('/users/change-password', payload);
    return data;
  },
  async listSessions() {
    const { data } = await api.get('/users/sessions');
    return data.data;
  },
  async revokeOtherSessions() {
    const { data } = await api.post('/users/sessions/revoke-others');
    return data;
  },
};
