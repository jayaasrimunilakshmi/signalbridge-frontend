import { openDB } from 'idb';

const DB_NAME = 'signalbridge_offline_db';
const DB_VERSION = 3;

let dbPromise = null;

export function getOfflineDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('requests')) {
          const reqStore = db.createObjectStore('requests', { keyPath: 'requestId' });
          reqStore.createIndex('syncStatus', 'syncStatus', { unique: false });
          reqStore.createIndex('deliveryState', 'deliveryState', { unique: false });
          reqStore.createIndex('offlineCreatedAt', 'offlineCreatedAt', { unique: false });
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
    });
  }
  return dbPromise;
}
