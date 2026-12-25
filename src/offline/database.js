import { openDB } from 'idb';

const DB_NAME = 'signalbridge_offline_db';
const DB_VERSION = 3;
const STORAGE_FALLBACK_KEY = 'signalbridge_offline_fallback_v1';

const KEY_PATHS = {
  requests: 'requestId',
  notifications: 'notificationId',
  cachedResources: 'resourceId',
  deviceMeta: 'key',
  cachedAlerts: 'alertId',
};

let dbPromise = null;
let fallbackInstance = null;

function readFallbackData() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_FALLBACK_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeFallbackData(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_FALLBACK_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota issues safely
  }
}

function createStorageFallbackDb() {
  if (fallbackInstance) return fallbackInstance;

  const memoryState = readFallbackData();

  const ensureStore = (name) => {
    if (!Array.isArray(memoryState[name])) memoryState[name] = [];
    return memoryState[name];
  };

  const getKey = (storeName, item) => {
    const kp = KEY_PATHS[storeName] || 'id';
    return item?.[kp];
  };

  const api = {
    __isFallbackStorage: true,
    async getAll(storeName) {
      return [...ensureStore(storeName)];
    },
    async get(storeName, key) {
      const kp = KEY_PATHS[storeName] || 'id';
      return ensureStore(storeName).find((item) => item?.[kp] === key);
    },
    async put(storeName, item) {
      const arr = ensureStore(storeName);
      const kp = KEY_PATHS[storeName] || 'id';
      let k = item?.[kp];
      if (!k && kp === 'id') {
        k = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      }
      const next = { ...item, ...(kp === 'id' ? { id: k } : {}) };
      const idx = arr.findIndex((existing) => existing?.[kp] === k);
      if (idx >= 0) arr[idx] = next;
      else arr.push(next);
      writeFallbackData(memoryState);
      return k;
    },
    async add(storeName, item) {
      return api.put(storeName, item);
    },
    async delete(storeName, key) {
      const kp = KEY_PATHS[storeName] || 'id';
      memoryState[storeName] = ensureStore(storeName).filter((item) => item?.[kp] !== key);
      writeFallbackData(memoryState);
    },
    transaction(storeName) {
      const store = {
        clear: async () => {
          memoryState[storeName] = [];
          writeFallbackData(memoryState);
        },
        put: async (item) => api.put(storeName, item),
        add: async (item) => api.add(storeName, item),
        getAll: async () => api.getAll(storeName),
      };
      return { store, done: Promise.resolve() };
    },
  };

  fallbackInstance = api;
  return api;
}

export async function getOfflineDb() {
  if (typeof indexedDB === 'undefined') {
    return createStorageFallbackDb();
  }

  if (!dbPromise) {
    const opener = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, _oldVersion, _newVersion, tx) {
        if (!db.objectStoreNames.contains('requests')) {
          const reqStore = db.createObjectStore('requests', { keyPath: 'requestId' });
          reqStore.createIndex('syncStatus', 'syncStatus', { unique: false });
          reqStore.createIndex('deliveryState', 'deliveryState', { unique: false });
          reqStore.createIndex('offlineCreatedAt', 'offlineCreatedAt', { unique: false });
        } else if (tx) {
          const reqStore = tx.objectStore('requests');
          if (!reqStore.indexNames.contains('deliveryState')) {
            reqStore.createIndex('deliveryState', 'deliveryState', { unique: false });
          }
        }
        if (!db.objectStoreNames.contains('notifications')) {
          const notifStore = db.createObjectStore('notifications', { keyPath: 'notificationId' });
          notifStore.createIndex('deliveryStatus', 'deliveryStatus', { unique: false });
        }
        if (!db.objectStoreNames.contains('cachedResources')) {
          db.createObjectStore('cachedResources', { keyPath: 'resourceId' });
        }
        if (!db.objectStoreNames.contains('syncLogs')) {
          db.createObjectStore('syncLogs', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('deviceMeta')) {
          db.createObjectStore('deviceMeta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('relayLogs')) {
          const relayStore = db.createObjectStore('relayLogs', { keyPath: 'id', autoIncrement: true });
          relayStore.createIndex('requestId', 'requestId', { unique: false });
        }
        if (!db.objectStoreNames.contains('cachedAlerts')) {
          db.createObjectStore('cachedAlerts', { keyPath: 'alertId' });
        }
      },
      blocking(currentVersion, blockedVersion, event) {
        // Close existing connection cleanly so version upgrades in another tab never deadlock
        try {
          event?.target?.close?.();
        } catch {
          // ignore
        }
        dbPromise = null;
      },
      terminated() {
        dbPromise = null;
      },
    });

    const timeoutGuard = new Promise((resolve) => {
      setTimeout(() => resolve(createStorageFallbackDb()), 1200);
    });

    dbPromise = Promise.race([opener, timeoutGuard])
      .then((conn) => {
        if (conn?.__isFallbackStorage) {
          dbPromise = null;
        }
        return conn;
      })
      .catch(() => {
        dbPromise = null;
        return createStorageFallbackDb();
      });
  }

  return dbPromise;
}
