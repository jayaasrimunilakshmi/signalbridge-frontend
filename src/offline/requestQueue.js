import { v4 as uuidv4 } from 'uuid';
import { getOfflineDb } from './database';
import { getDeviceRelayAlias } from './deviceIdentity';
import {
  DELIVERY_STATES,
  computeRelayChecksum,
  validateRelayEnvelope,
} from './relayProtocol';

export { DELIVERY_STATES };

const DEFAULT_EXPIRY_MS = 48 * 60 * 60 * 1000;

export async function saveOfflineRequest({
  category,
  description,
  approximateLocation,
  coordinates,
  priority = 'medium',
  citizenIdentifier = '',
}) {
  const db = await getOfflineDb();
  const deviceAlias = await getDeviceRelayAlias();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + DEFAULT_EXPIRY_MS).toISOString();
  const requestId = uuidv4();
  const hops = [{ d: deviceAlias, t: now, ch: 'local_offline' }];

  const record = {
    requestId,
    incidentId: requestId,
    citizenIdentifier: citizenIdentifier || deviceAlias,
    category,
    description: description.trim(),
    approximateLocation: approximateLocation.trim(),
    ...(coordinates ? { coordinates } : {}),
    priority,
    offlineOrigin: true,
    syncStatus: 'pending_sync',
    deliveryState: 'WAITING_FOR_CONNECTION',
    source: 'local_offline',
    channel: 'local_offline',
    payloadVersion: 2,
    hops,
    hopCount: 0,
    relayHistory: [
      {
        deviceAlias,
        channel: 'local_offline',
        relayedAt: now,
        hopNumber: 1,
        acknowledgedByDevice: true,
      },
    ],
    acknowledgementHistory: [
      {
        actorName: deviceAlias,
        actorRole: 'citizen_device',
        action: 'saved_locally',
        timestamp: now,
        notes: 'Saved in IndexedDB offline vault. Waiting for BLE, gateway, or internet route.',
      },
    ],
    offlineCreatedAt: now,
    expiresAt,
    updatedAt: now,
    checksum: computeRelayChecksum({
      v: 2,
      incidentId: requestId,
      category,
      approximateLocation: approximateLocation.trim(),
      timestamp: now,
      hops,
    }),
  };

  await db.put('requests', record);
  await db.add('relayLogs', {
    requestId,
    event: 'SAVED_LOCALLY',
    deviceAlias,
    channel: 'local_offline',
    hopCount: 0,
    timestamp: now,
  });

  return record;
}

export async function ingestRelayedEnvelope(
  rawEnvelope,
  { channel = 'ble_gatt', senderAlias = '' } = {}
) {
  const payload = validateRelayEnvelope(rawEnvelope);
  const db = await getOfflineDb();
  const deviceAlias = await getDeviceRelayAlias();
  const existing = await db.get('requests', payload.id);

  if (existing) {
    return { status: 'duplicate', record: existing };
  }

  const now = new Date().toISOString();
  const incomingHops = Array.isArray(payload.hops) ? [...payload.hops] : [];
  if (!incomingHops.length || incomingHops[incomingHops.length - 1].d !== deviceAlias) {
    incomingHops.push({ d: deviceAlias, t: now, ch: channel });
  }
  const cappedHops = incomingHops.slice(-10);
  const hopCount = Math.max(0, cappedHops.length - 1);

  const record = {
    requestId: payload.id,
    incidentId: payload.id,
    citizenIdentifier: payload.cit || '',
    category: payload.cat,
    description: payload.desc,
    approximateLocation: payload.loc,
    ...(payload.coords ? { coordinates: payload.coords } : {}),
    priority: payload.prio || 'medium',
    offlineOrigin: true,
    syncStatus: 'pending_sync',
    deliveryState: 'RELAYED_TO_DEVICE',
    source: channel === 'shelter_gateway' ? 'shelter_gateway' : 'device_relay',
    channel,
    payloadVersion: 2,
    hops: cappedHops,
    hopCount,
    relayHistory: cappedHops.map((h, i) => ({
      deviceAlias: h.d,
      channel: h.ch || channel,
      relayedAt: h.t,
      hopNumber: i + 1,
      acknowledgedByDevice: true,
    })),
    acknowledgementHistory: [
      {
        actorName: deviceAlias,
        actorRole: 'relay_carrier',
        action: 'received',
        timestamp: now,
        notes: `Received via ${channel}${senderAlias ? ` from ${senderAlias}` : ''}. Pending cloud sync.`,
      },
    ],
    offlineCreatedAt: payload.ts,
    expiresAt: payload.expiresAt,
    importedAt: now,
    updatedAt: now,
    checksum: computeRelayChecksum({
      v: 2,
      incidentId: payload.id,
      category: payload.cat,
      approximateLocation: payload.loc,
      timestamp: payload.ts,
      hops: cappedHops,
    }),
  };

  await db.put('requests', record);
  await db.add('relayLogs', {
    requestId: payload.id,
    event: `RELAY_RECEIVED_${channel.toUpperCase()}`,
    deviceAlias,
    channel,
    hopCount,
    timestamp: now,
  });

  return { status: 'imported', record };
}

export async function markRequestRelayedOnDevice(requestId, { peerName, channel = 'ble_gatt' }) {
  const db = await getOfflineDb();
  const record = await db.get('requests', requestId);
  if (!record) return null;

  const now = new Date().toISOString();
  record.deliveryState = 'RELAYED_TO_DEVICE';
  record.channel = channel;
  record.relayHistory = [
    ...(record.relayHistory || []),
    {
      deviceAlias: peerName || 'Peer Device',
      channel,
      relayedAt: now,
      hopNumber: (record.relayHistory?.length || 0) + 1,
      acknowledgedByDevice: true,
    },
  ];
  record.acknowledgementHistory = [
    ...(record.acknowledgementHistory || []),
    {
      actorName: peerName || 'Peer Device',
      actorRole: 'peer_relay',
      action: 'received',
      timestamp: now,
      notes: `Acknowledged over ${channel}.`,
    },
  ];
  record.updatedAt = now;
  await db.put('requests', record);
  await db.add('relayLogs', {
    requestId,
    event: `RELAY_ACK_${channel.toUpperCase()}`,
    deviceAlias: peerName || 'Peer Device',
    channel,
    hopCount: record.hopCount || 0,
    timestamp: now,
  });

  return record;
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
  const relayed = requests.filter(
    (r) => r.source === 'device_relay' || r.deliveryState === 'RELAYED_TO_DEVICE'
  ).length;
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
