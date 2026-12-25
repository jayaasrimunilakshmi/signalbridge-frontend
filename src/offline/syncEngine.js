import api from '../services/api';
import { getOfflineDb } from './database';
import { getDeviceRelayAlias } from './deviceIdentity';
import { computeQrChecksum } from './qrService';

export async function syncPendingOfflineRequests() {
  const db = await getOfflineDb();
  const all = await db.getAll('requests');
  const candidates = all.filter(
    (item) => item.syncStatus === 'pending_sync' || item.syncStatus === 'sync_failed'
  );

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
    const version = item.qrPayloadVersion || (hops.length > 0 ? 2 : 1);
    const checksum =
      item.checksum ||
      computeQrChecksum({
        v: version,
        id: item.requestId,
        cat: item.category,
        loc: item.approximateLocation,
        ts: item.offlineCreatedAt,
        hops,
      });

    return {
      requestId: item.requestId,
      category: item.category,
      description: item.description,
      approximateLocation: item.approximateLocation,
      ...(hasValidCoords
        ? { coordinates: { lat: item.coordinates.lat, lng: item.coordinates.lng } }
        : {}),
      offlineCreatedAt: item.offlineCreatedAt,
      qrPayloadVersion: version,
      source: item.source || 'local_offline',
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
      existing.serverStatus = res.serverStatus || 'pending';
      existing.syncedAt = res.syncedAt || new Date().toISOString();
      existing.syncError = null;
      await db.add('relayLogs', {
        requestId: res.requestId,
        event: res.status === 'duplicate' ? 'CLOUD_DEDUPLICATED' : 'CLOUD_SYNCED',
        deviceAlias,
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
