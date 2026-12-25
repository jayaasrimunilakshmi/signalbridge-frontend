const DEFAULT_PRODUCTION_BACKEND_ORIGIN = 'https://signalbridge-backend-lxhl.onrender.com';

function isLocalBrowserHost() {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/**
 * Resolves a single consistent API base URL ending with `/api`:
 * - Uses VITE_API_BASE_URL when provided (normalizing missing `/api` or trailing slashes)
 * - Falls back to local Vite proxy `/api` during local development
 * - Falls back to the Render backend in hosted production builds if env var is omitted
 */
export function resolveApiBaseUrl() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const raw = String(env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

  if (raw) {
    if (/^https?:\/\//i.test(raw)) {
      return raw.endsWith('/api') ? raw : `${raw}/api`;
    }
    return raw.startsWith('/') ? raw : `/${raw}`;
  }

  if (env.PROD || !isLocalBrowserHost()) {
    return `${DEFAULT_PRODUCTION_BACKEND_ORIGIN}/api`;
  }

  return '/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

export const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? API_BASE_URL.replace(/\/api\/?$/, '')
  : typeof window !== 'undefined'
  ? window.location.origin
  : '';

export const SOCKET_BASE_URL = API_ORIGIN;

/**
 * Extracts a clear user-facing error message from Axios/fetch errors
 * without exposing stack traces, credentials, or internal details.
 */
export function extractApiErrorMessage(err, fallback = 'Request could not be completed. Please try again.') {
  if (!err) return fallback;

  if (err.response) {
    const { status, data } = err.response;

    if (data && typeof data === 'object') {
      const details = Array.isArray(data.details)
        ? data.details
            .map((d) => (typeof d?.message === 'string' ? d.message.trim() : ''))
            .filter(Boolean)
        : [];

      const uniqueDetails = Array.from(new Set(details));
      if (uniqueDetails.length > 0) {
        if (!data.message || data.message === 'Validation failed.' || data.message === 'Invalid data provided.') {
          return uniqueDetails.join(' ');
        }
        return `${data.message} ${uniqueDetails.join(' ')}`;
      }

      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message.trim();
      }
    }

    if (status === 404) {
      return 'API endpoint not found (HTTP 404). Please verify the backend API URL configuration.';
    }
    if (status === 429) {
      return 'Too many attempts. Please wait a few minutes before trying again.';
    }
    if (status >= 500) {
      return 'The server encountered an error while processing your request. Please try again shortly.';
    }
    return fallback;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Reconnect to the internet or use the Offline Queue.';
  }

  if (err.code === 'ECONNABORTED' || /timeout/i.test(String(err.message || ''))) {
    return `The backend server (${API_ORIGIN || 'SignalBridge API'}) took too long to respond while waking up or processing. Please wait a few seconds and try again.`;
  }

  return `Unable to reach the SignalBridge backend server (${API_ORIGIN || 'API'}). The server may be waking up from sleep or temporarily unreachable — please try again in a few seconds.`;
}
