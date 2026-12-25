import { getOfflineDb } from './database.js';

export const OFFLINE_NOTIF_EVENT = 'sb:notifications-updated';
const NOTIF_MIRROR_KEY = 'signalbridge_notifications_mirror_v1';

let memoryNotifs = null;

function loadMirror() {
  if (Array.isArray(memoryNotifs)) return [...memoryNotifs];
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(NOTIF_MIRROR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryNotifs = parsed;
          return [...parsed];
        }
      }
    }
  } catch {
    // Ignore storage read error
  }
  memoryNotifs = [];
  return [];
}

function saveMirror(list) {
  const dedupMap = new Map();
  for (const item of list) {
    if (item?.notificationId) {
      dedupMap.set(item.notificationId, item);
    }
  }
  const sorted = [...dedupMap.values()]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 60);
  memoryNotifs = sorted;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NOTIF_MIRROR_KEY, JSON.stringify(sorted));
    }
  } catch {
    // Ignore storage quota error
  }
  return sorted;
}

function notifyListeners() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_NOTIF_EVENT));
  }
}

/**
 * Fires an OS / Browser notification when permission is already granted.
 * Prefers ServiceWorkerRegistration.showNotification (required for Chrome/Android PWAs)
 * and falls back cleanly to standard Notification() on desktop/dev contexts.
 */
export async function showSystemNotification(
  title,
  body,
  { tag = 'signalbridge-alert', url = '/citizen/offline' } = {}
) {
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

  // Update synchronous mirror + React UI immediately without waiting on IndexedDB locks
  saveMirror([entry, ...loadMirror()]);
  notifyListeners();

  if (fireOsNotification) {
    showSystemNotification(`SignalBridge • ${title}`, body, { tag: id, url }).catch(() => {});
  }

  try {
    const db = await getOfflineDb();
    await db.put('notifications', entry);
  } catch {
    // Mirror retains entry reliably even if IDB fails
  }

  return entry;
}

export async function cacheServerNotifications(serverItems = []) {
  const normalized = serverItems
    .filter((item) => item?.notificationId)
    .map((item) => ({ ...item, isOfflineLocal: false }));
  if (!normalized.length) return;

  saveMirror([...normalized, ...loadMirror()]);
  notifyListeners();

  try {
    const db = await getOfflineDb();
    for (const item of normalized) {
      await db.put('notifications', item);
    }
  } catch {
    // Ignore IDB write error
  }
}

export async function listOfflineNotifications() {
  const mirror = loadMirror();
  try {
    const db = await getOfflineDb();
    const idbItems = await db.getAll('notifications');
    return saveMirror([...mirror, ...idbItems]);
  } catch {
    return mirror;
  }
}

export async function acknowledgeOfflineNotification(notificationId) {
  const now = new Date().toISOString();
  const current = loadMirror();
  let updated = null;
  const nextList = current.map((n) => {
    if (n.notificationId !== notificationId) return n;
    updated = {
      ...n,
      acknowledgedAt: now,
      deliveryStatus: 'acknowledged',
      deliveryState:
        n.deliveryState === 'SAVED_LOCALLY' ? 'WAITING_FOR_CONNECTION' : n.deliveryState,
    };
    return updated;
  });

  if (updated) {
    saveMirror(nextList);
    notifyListeners();
  }

  try {
    const db = await getOfflineDb();
    const existing = await db.get('notifications', notificationId);
    if (existing) {
      const dbUpdated = updated || {
        ...existing,
        acknowledgedAt: now,
        deliveryStatus: 'acknowledged',
      };
      await db.put('notifications', dbUpdated);
      updated = dbUpdated;
      saveMirror([dbUpdated, ...loadMirror()]);
      notifyListeners();
    }
  } catch {
    // Ignore IDB error
  }

  return updated;
}
