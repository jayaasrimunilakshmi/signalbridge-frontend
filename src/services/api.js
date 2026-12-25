import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

// Cross-origin deployments (Vercel frontend -> Render backend) cannot read backend cookies
// via document.cookie, so mirror the CSRF token returned by the backend JSON in memory.
let csrfTokenMemory = null;
let csrfPromise = null;

export async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh) {
    const existing = readCookie('sb_csrf_token') || csrfTokenMemory;
    if (existing) return existing;
  }
  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf-token')
      .then((res) => {
        const token = res.data?.csrfToken || readCookie('sb_csrf_token') || null;
        if (token) csrfTokenMemory = token;
        return token;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    let token = readCookie('sb_csrf_token') || csrfTokenMemory;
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
  (response) => {
    const rotatedCsrf = response?.data?.csrfToken || response?.data?.data?.csrfToken;
    if (rotatedCsrf) {
      csrfTokenMemory = rotatedCsrf;
    }
    if (response?.config?.url?.includes('/auth/logout')) {
      csrfTokenMemory = null;
    }
    return response;
  },
  async (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const originalConfig = error?.config;

    if (status === 403 && code === 'CSRF_INVALID' && originalConfig && !originalConfig._csrfRetried) {
      originalConfig._csrfRetried = true;
      csrfTokenMemory = null;
      try {
        const freshToken = await ensureCsrfToken(true);
        if (freshToken) {
          originalConfig.headers = {
            ...originalConfig.headers,
            'X-CSRF-Token': freshToken,
          };
          return api(originalConfig);
        }
      } catch {
        // Fall through to reject original error
      }
    }

    if (!error?.response && typeof console !== 'undefined') {
      console.warn('[SignalBridge API] Network/Timeout failure:', {
        method: originalConfig?.method?.toUpperCase() || 'UNKNOWN',
        url: originalConfig?.url || '',
        baseURL: originalConfig?.baseURL || API_BASE_URL,
        code: error?.code || 'ERR_NETWORK',
        message: error?.message || 'Network Error',
      });
    }

    if (status === 401 && ['SESSION_EXPIRED', 'SESSION_REVOKED', 'INVALID_TOKEN'].includes(code)) {
      window.dispatchEvent(new CustomEvent('signalbridge:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
