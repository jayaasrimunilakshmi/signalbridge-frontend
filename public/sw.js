const CACHE_NAME = 'signalbridge-shell-v3';
const APP_SHELL_URLS = ['/', '/index.html', '/manifest.json', '/icons/icon.svg'];
const DEV_BYPASS_PREFIXES = ['/src/', '/node_modules/', '/@vite/', '/@react-refresh', '/@fs/', '/@id/'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never intercept cross-origin requests (Render API, Socket.IO, S3) or API / dev HMR calls
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/socket.io/') ||
    DEV_BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  ) {
    return;
  }

  // Navigation requests: network first; never poison cached /index.html with 404/5xx error pages
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          const contentType = response.headers.get('content-type') || '';
          if (response.ok && contentType.includes('text/html')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)).catch(() => {});
            return response;
          }
          if (response.status === 404) {
            const cachedShell = await caches.match('/index.html');
            if (cachedShell) return cachedShell;
            const indexResp = await fetch('/index.html').catch(() => null);
            if (indexResp && indexResp.ok) {
              const idxClone = indexResp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', idxClone)).catch(() => {});
              return indexResp;
            }
          }
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Built static assets: cache first only for verified HTTP 200 same-origin production assets
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/favicon.ico'
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        });
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/citizen/offline';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) client.navigate(targetUrl);
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});
