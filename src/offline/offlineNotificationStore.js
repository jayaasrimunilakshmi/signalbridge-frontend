import { getOfflineDb } from './database.js';

export const OFFLINE_NOTIF_EVENT = 'sb:notifications-updated';

function notifyListeners() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_NOTIF_EVENT));
  }
}

/**
 * Fires an OS / Browser notification when permission is already granted.
 * Uses ServiceWorkerRegistration.showNotification first (required by Android/PWA Chromium)
 * and falls back cleanly to standard Notification() on desktop/dev contexts.
 */
export async function showSystemNotification(title, body, { tag = 'signalbridge-alert', url = '/citizen/offline' } = {}) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icons/icon.svg',
          badge: '/icons/icon.svg',
          data: { url },
          renotify: true,
        });
        return true;
      }
    }
  } catch {
    // Fall through to foreground Notification constructor
  }

  try {
    // eslint-disable-next-line no-new
    new Notification(title, { body, tag, icon: '/icons/icon.svg' });
    return true;
  } catch {
    return false;
  }
}

export async function recordOfflineNotification({
  notificationId,
  incidentId = '',
  title,
  body,
  priority = 'medium',
  deliveryState = 'SAVED_LOCALLY',
  fireOsNotification = true,
  url = '/citizen/offline',
}) {
  const id = notificationId || `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const entry = {
    notificationId: id,
    incidentId,
    title,
    body,
    priority,
    deliveryState,
    deliveryStatus: 'delivered',
    isOfflineLocal: true,
    createdAt: now,
    acknowledgedAt: null,
  };

  try {
    const db = await getOfflineDb();
    await db.put('notifications', entry);
    notifyListeners();
  } catch {
    // Ignore IDB write failure safely
  }

  if (fireOsNotification) {
    await showSystemNotification(`SignalBridge • ${title}`, body, { tag: id, url });
  }

  return entry;
}

export async function cacheServerNotifications(serverItems = []) {
  try {
    const db = await getOfflineDb();
    for (const item of serverItems) {
      if (item?.notificationId) {
        await db.put('notifications', {
          ...item,
          isOfflineLocal: false,
        });
      }
    }
    notifyListeners();
  } catch {
    // Ignore IDB error
  }
}

export async function listOfflineNotifications() {
  try {
    const db = await getOfflineDb();
    const all = await db.getAll('notifications');
    return all.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  } catch {
    return [];
  }
}

export async function acknowledgeOfflineNotification(notificationId) {
  try {
    const db = await getOfflineDb();
    const existing = await db.get('notifications', notificationId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const updated = {
      ...existing,
      acknowledgedAt: now,
      deliveryStatus: 'acknowledged',
      deliveryState:
        existing.deliveryState === 'SAVED_LOCALLY' ? 'WAITING_FOR_CONNECTION' : existing.deliveryState,
    };
    await db.put('notifications', updated);
    notifyListeners();
    return updated;
  } catch {
    return null;
  }
}
