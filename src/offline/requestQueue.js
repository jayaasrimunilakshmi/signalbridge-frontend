import { v4 as uuidv4 } from 'uuid';
import { getOfflineDb } from './database';
import { getDeviceRelayAlias } from './deviceIdentity';
import { computeQrChecksum, validateQrString } from './qrService';

export async function saveOfflineRequest({ category, description, approximateLocation, coordinates }) {
  const db = await getOfflineDb();
  const deviceAlias = await getDeviceRelayAlias();
  const now = new Date().toISOString();
  const requestId = uuidv4();
  const hops = [{ d: deviceAlias, t: now }];

  const record = {
    requestId,
    category,
    description: description.trim(),
    approximateLocation: approximateLocation.trim(),
    ...(coordinates ? { coordinates } : {}),
    offlineOrigin: true,
    syncStatus: 'pending_sync',
    source: 'local_offline',
    qrPayloadVersion: 2,
    hops,
    hopCount: 0,
    offlineCreatedAt: now,
    updatedAt: now,
    checksum: computeQrChecksum({
      v: 2,
      id: requestId,
      cat: category,
      loc: approximateLocation.trim(),
      ts: now,
      hops,
    }),
  };

  await db.put('requests', record);
  await db.add('relayLogs', {
    requestId,
    event: 'LOCAL_CREATED',
    deviceAlias,
    hopCount: 0,
    timestamp: now,
  });

  return record;
}

export async function importQrRequest(rawQrText) {
  const payload = validateQrString(rawQrText);
  const db = await getOfflineDb();
  const deviceAlias = await getDeviceRelayAlias();
  const existing = await db.get('requests', payload.id);

  if (existing) {
    return { status: 'duplicate', record: existing };
  }

  const now = new Date().toISOString();
  const incomingHops = Array.isArray(payload.hops) ? [...payload.hops] : [];
  // Append this device's relay hop if not already the latest hop
  if (!incomingHops.length || incomingHops[incomingHops.length - 1].d !== deviceAlias) {
    incomingHops.push({ d: deviceAlias, t: now });
  }
  const cappedHops = incomingHops.slice(-10);
  const hopCount = Math.max(0, cappedHops.length - 1);

  const record = {
    requestId: payload.id,
    category: payload.cat,
    description: payload.desc,
    approximateLocation: payload.loc,
    ...(payload.coords ? { coordinates: payload.coords } : {}),
    offlineOrigin: true,
    syncStatus: 'pending_sync',
    source: 'qr_import',
    qrPayloadVersion: 2,
    hops: cappedHops,
    hopCount,
    offlineCreatedAt: payload.ts,
    importedAt: now,
    updatedAt: now,
    checksum: computeQrChecksum({
      v: 2,
      id: payload.id,
      cat: payload.cat,
      loc: payload.loc,
      ts: payload.ts,
      hops: cappedHops,
    }),
  };

  await db.put('requests', record);
  await db.add('relayLogs', {
    requestId: payload.id,
    event: 'QR_RELAY_IMPORTED',
    deviceAlias,
    hopCount,
    timestamp: now,
  });

  return { status: 'imported', record };
}

export async function listOfflineRequests() {
  const db = await getOfflineDb();
  const all = await db.getAll('requests');
  return all.sort((a, b) => new Date(b.offlineCreatedAt) - new Date(a.offlineCreatedAt));
}

export async function getRelayOverview() {
  const db = await getOfflineDb();
  const [requests, relayLogs, deviceAlias] = await Promise.all([
    listOfflineRequests(),
    db.getAll('relayLogs'),
    getDeviceRelayAlias(),
  ]);

  const locallyCreated = requests.filter((r) => r.source === 'local_offline').length;
  const relayed = requests.filter((r) => r.source === 'qr_import').length;
  const pendingSync = requests.filter(
    (r) => r.syncStatus === 'pending_sync' || r.syncStatus === 'sync_failed'
  ).length;
  const synced = requests.filter((r) => r.syncStatus === 'synced').length;

  return {
    deviceAlias,
    stats: {
      locallyCreated,
      relayed,
      pendingSync,
      synced,
      totalHopsObserved: requests.reduce((sum, r) => sum + (r.hopCount || 0), 0),
    },
    requests,
    relayLogs: relayLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 40),
  };
}

export async function getPendingSyncCount() {
  const db = await getOfflineDb();
  const all = await db.getAll('requests');
  return all.filter((r) => r.syncStatus === 'pending_sync' || r.syncStatus === 'sync_failed').length;
}

export async function removeOfflineRequest(requestId) {
  const db = await getOfflineDb();
  await db.delete('requests', requestId);
}

export async function cachePublicResources(resources) {
  const db = await getOfflineDb();
  const tx = db.transaction('cachedResources', 'readwrite');
  await tx.store.clear();
  for (const item of resources) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function getCachedResources() {
  const db = await getOfflineDb();
  return db.getAll('cachedResources');
}

export async function cacheEmergencyAlerts(alerts) {
  const db = await getOfflineDb();
  const tx = db.transaction('cachedAlerts', 'readwrite');
  await tx.store.clear();
  for (const item of alerts) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function getCachedEmergencyAlerts() {
  const db = await getOfflineDb();
  return db.getAll('cachedAlerts');
}
