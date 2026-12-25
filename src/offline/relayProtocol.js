import { z } from 'zod';
import { sha256Hex } from '../utils/sha256.js';

const FORBIDDEN_FIELDS = ['password', 'passwordHash', 'token', 'jwt', 'secret', 'email', 'phone', 'ssn'];

export const DELIVERY_STATES = {
  SAVED_LOCALLY: 'SAVED_LOCALLY',
  WAITING_FOR_CONNECTION: 'WAITING_FOR_CONNECTION',
  RELAY_AVAILABLE: 'RELAY_AVAILABLE',
  RELAYED_TO_DEVICE: 'RELAYED_TO_DEVICE',
  SYNCED_TO_SERVER: 'SYNCED_TO_SERVER',
  RECEIVED_BY_RESPONDER: 'RECEIVED_BY_RESPONDER',
};

export const RELAY_CHANNELS = [
  'internet',
  'local_offline',
  'ble_gatt',
  'wifi_direct',
  'shelter_gateway',
  'broadcast',
];

export const relayHopSchema = z.object({
  d: z.string().trim().min(2).max(60),
  t: z.string().datetime({ offset: true }),
  ch: z.enum(RELAY_CHANNELS).optional().default('local_offline'),
});

export const relayEnvelopeSchema = z.object({
  v: z.literal(2).default(2),
  id: z.string().uuid(),
  cat: z.enum(['food', 'water', 'shelter', 'medical', 'rescue', 'police', 'other']),
  desc: z.string().trim().min(5).max(800),
  loc: z.string().trim().min(2).max(200),
  coords: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  prio: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  cit: z.string().trim().max(100).optional(),
  ts: z.string().datetime({ offset: true }),
  expiresAt: z.string().datetime({ offset: true }).optional(),
  channel: z.enum(RELAY_CHANNELS).optional().default('ble_gatt'),
  hops: z.array(relayHopSchema).max(12).optional().default([]),
  checksum: z.string().min(8).max(64).optional(),
});

export function computeRelayChecksum(payload) {
  const version = payload.v || 2;
  const id = payload.incidentId || payload.id;
  const cat = payload.category || payload.cat;
  const loc = payload.approximateLocation || payload.loc;
  const ts = payload.timestamp || payload.ts;
  const hops = payload.hops || [];
  const hopsDigest = hops.map((h) => `${h.d}@${h.t}`).join(',');
  return sha256Hex(`${version}|${id}|${cat}|${loc}|${ts}|${hopsDigest}`).slice(0, 16);
}

/**
 * Builds a privacy-preserving versioned D2D relay packet containing only emergency fields,
 * hop lineage, expiry policy, and SHA-256 integrity hash (no secrets or user credentials).
 */
export function buildRelayEnvelope(request, channel = 'ble_gatt') {
  const hasValidCoords =
    request.coordinates &&
    typeof request.coordinates.lat === 'number' &&
    typeof request.coordinates.lng === 'number';

  const hops = Array.isArray(request.hops)
    ? request.hops.slice(-10).map((h) => ({ d: h.d, t: h.t, ch: h.ch || channel }))
    : Array.isArray(request.relayHistory)
    ? request.relayHistory.slice(-10).map((h) => ({
        d: h.deviceAlias || h.d,
        t: h.relayedAt || h.t,
        ch: h.channel || channel,
      }))
    : [];

  const ts = request.offlineCreatedAt || request.createdAt || new Date().toISOString();
  const expiresAt =
    request.expiresAt || new Date(Date.parse(ts) + 48 * 60 * 60 * 1000).toISOString();

  const base = {
    v: 2,
    id: request.requestId || request.incidentId,
    cat: request.category,
    desc: String(request.description).trim().slice(0, 600),
    loc: String(request.approximateLocation).trim().slice(0, 180),
    ...(hasValidCoords
      ? { coords: { lat: request.coordinates.lat, lng: request.coordinates.lng } }
      : {}),
    prio: request.priority || 'medium',
    ...(request.citizenIdentifier ? { cit: String(request.citizenIdentifier).slice(0, 80) } : {}),
    ts,
    expiresAt,
    channel,
    hops,
  };

  return {
    ...base,
    checksum: computeRelayChecksum(base),
  };
}

export function validateRelayEnvelope(rawData) {
  let parsedJson;
  try {
    parsedJson = typeof rawData === 'string' ? JSON.parse(rawData.trim()) : rawData;
  } catch {
    throw new Error('Relay packet is not valid JSON.');
  }

  if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
    throw new Error('Invalid SignalBridge relay envelope.');
  }

  for (const key of Object.keys(parsedJson)) {
    if (FORBIDDEN_FIELDS.includes(key)) {
      throw new Error(`Rejected unsafe relay packet containing forbidden field: ${key}`);
    }
  }

  const result = relayEnvelopeSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues?.[0];
    const hint = firstIssue ? ` (${firstIssue.path.join('.')}: ${firstIssue.message})` : '';
    throw new Error(`Relay packet failed validation${hint}.`);
  }

  const payload = result.data;
  if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
    throw new Error('Relay packet exceeded 48-hour expiry policy.');
  }

  if (payload.checksum) {
    const expected = computeRelayChecksum(payload);
    if (payload.checksum !== expected) {
      throw new Error('Relay integrity checksum mismatch. Packet rejected.');
    }
  }

  return payload;
}
