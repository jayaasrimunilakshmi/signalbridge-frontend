import { getOfflineDb } from './database.js';

const DEVICE_KEY = 'relay_device_alias';

function generateAlias() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SB-${suffix}`;
}

/**
 * Returns a persistent, anonymous device relay identifier (zero PII).
 */
export async function getDeviceRelayAlias() {
  try {
    const db = await getOfflineDb();
    const existing = await db.get('deviceMeta', DEVICE_KEY);
    if (existing?.value) return existing.value;

    const alias = generateAlias();
    await db.put('deviceMeta', { key: DEVICE_KEY, value: alias, createdAt: new Date().toISOString() });
    return alias;
  } catch {
    return generateAlias();
  }
}
