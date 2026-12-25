import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

let csrfPromise = null;

export async function ensureCsrfToken() {
  const existing = readCookie('sb_csrf_token');
  if (existing) return existing;
  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf-token')
      .then((res) => res.data?.csrfToken || readCookie('sb_csrf_token'))
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    let token = readCookie('sb_csrf_token');
    if (!token && !config.url?.includes('/auth/csrf-token')) {
      try {
        token = await ensureCsrfToken();
      } catch {
        // Offline or unreachable
      }
    }
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    if (status === 401 && ['SESSION_EXPIRED', 'SESSION_REVOKED', 'INVALID_TOKEN'].includes(code)) {
      window.dispatchEvent(new CustomEvent('signalbridge:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
