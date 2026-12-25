import api from '../services/api';
import { getOfflineDb } from './database';
import { getDeviceRelayAlias } from './deviceIdentity';
import { computeRelayChecksum } from './relayProtocol';

export async function syncPendingOfflineRequests() {
  const db = await getOfflineDb();
  const all = await db.getAll('requests');
  const nowMs = Date.now();

  const candidates = [];
  for (const item of all) {
    if (item.syncStatus !== 'pending_sync' && item.syncStatus !== 'sync_failed') continue;
    if (item.expiresAt && new Date(item.expiresAt).getTime() < nowMs) {
      item.syncStatus = 'sync_failed';
      item.syncError = 'Expired past 48-hour offline retention policy.';
      item.updatedAt = new Date().toISOString();
      await db.put('requests', item);
      continue;
    }
    candidates.push(item);
  }

  if (candidates.length === 0) {
    return {
      summary: { total: 0, synced: 0, duplicate: 0, conflict: 0, failed: 0 },
      results: [],
    };
  }

  const deviceAlias = await getDeviceRelayAlias();

  const payloadItems = candidates.map((item) => {
    const hasValidCoords =
      item.coordinates &&
      typeof item.coordinates.lat === 'number' &&
      typeof item.coordinates.lng === 'number';
    const hops = Array.isArray(item.hops) ? item.hops : [];
    const checksum =
      item.checksum ||
      computeRelayChecksum({
        v: 2,
        incidentId: item.requestId,
        category: item.category,
        approximateLocation: item.approximateLocation,
        timestamp: item.offlineCreatedAt,
        hops,
      });

    return {
      requestId: item.requestId,
      citizenIdentifier: item.citizenIdentifier || '',
      category: item.category,
      description: item.description,
      approximateLocation: item.approximateLocation,
      ...(hasValidCoords
        ? { coordinates: { lat: item.coordinates.lat, lng: item.coordinates.lng } }
        : {}),
      priority: item.priority || 'medium',
      offlineCreatedAt: item.offlineCreatedAt,
      ...(item.expiresAt ? { expiresAt: item.expiresAt } : {}),
      payloadVersion: 2,
      source: item.source || 'local_offline',
      channel: item.channel || 'local_offline',
      hops,
      checksum,
    };
  });

  const response = await api.post('/sync/batch', { items: payloadItems });
  const { summary, results } = response.data.data;

  for (const res of results) {
    const existing = await db.get('requests', res.requestId);
    if (!existing) continue;

    if (res.status === 'synced' || res.status === 'duplicate') {
      existing.syncStatus = 'synced';
      existing.deliveryState =
        res.deliveryState === 'RECEIVED_BY_RESPONDER'
          ? 'RECEIVED_BY_RESPONDER'
          : 'SYNCED_TO_SERVER';
      existing.serverStatus = res.serverStatus || 'pending';
      existing.incidentState = res.incidentState || 'PENDING';
      existing.syncedAt = res.syncedAt || new Date().toISOString();
      existing.syncError = null;
      await db.add('relayLogs', {
        requestId: res.requestId,
        event: res.status === 'duplicate' ? 'CLOUD_DEDUPLICATED' : 'CLOUD_SYNCED',
        deviceAlias,
        channel: 'internet',
        hopCount: existing.hopCount || 0,
        timestamp: existing.syncedAt,
      });
    } else if (res.status === 'conflict') {
      existing.syncStatus = 'conflict';
      existing.serverStatus = res.serverStatus;
      existing.syncError = res.reason;
    } else {
      existing.syncStatus = 'sync_failed';
      existing.syncError = res.reason || 'Sync failed';
    }
    existing.updatedAt = new Date().toISOString();
    await db.put('requests', existing);
  }

  await db.add('syncLogs', {
    timestamp: new Date().toISOString(),
    summary,
  });

  return { summary, results };
}
