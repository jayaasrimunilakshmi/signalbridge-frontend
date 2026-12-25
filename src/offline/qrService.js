import QRCode from 'qrcode';
import { z } from 'zod';
import { sha256Hex } from '../utils/sha256.js';

const FORBIDDEN_FIELDS = ['password', 'passwordHash', 'token', 'jwt', 'secret', 'email', 'phone'];

export const qrHopSchema = z.object({
  d: z.string().trim().min(2).max(40),
  t: z.string().datetime({ offset: true }),
});

export const qrPayloadSchema = z.object({
  v: z.union([z.literal(1), z.literal(2)]),
  id: z.string().uuid(),
  cat: z.enum(['food', 'water', 'shelter', 'medical', 'other']),
  desc: z.string().trim().min(5).max(800),
  loc: z.string().trim().min(2).max(200),
  coords: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  ts: z.string().datetime({ offset: true }),
  origin: z.literal('offline_qr').default('offline_qr'),
  hops: z.array(qrHopSchema).max(12).optional().default([]),
  checksum: z.string().min(8).max(64).optional(),
});

export function computeQrChecksum(payload) {
  const version = payload.v || 1;
  const base = `${version}|${payload.id}|${payload.cat}|${payload.loc}|${payload.ts}`;
  if (version >= 2) {
    const hopsDigest = (payload.hops || []).map((h) => `${h.d}@${h.t}`).join(',');
    return sha256Hex(`${base}|${hopsDigest}`).slice(0, 16);
  }
  return sha256Hex(base).slice(0, 16);
}

/**
 * Builds a compact, privacy-preserving versioned QR v2 payload preserving multi-hop relay history.
 * Never embeds passwords, auth tokens, emails, or phone numbers.
 */
export function buildCompactQrPayload(request) {
  const hasValidCoords =
    request.coordinates &&
    typeof request.coordinates.lat === 'number' &&
    typeof request.coordinates.lng === 'number';

  const hops = Array.isArray(request.hops)
    ? request.hops.slice(-10)
    : Array.isArray(request.relayHistory)
    ? request.relayHistory.slice(-10).map((h) => ({
        d: h.deviceAlias || h.d,
        t: h.relayedAt || h.t,
      }))
    : [];

  const version = hops.length > 0 || request.qrPayloadVersion === 2 ? 2 : 1;
  const base = {
    v: version,
    id: request.requestId,
    cat: request.category,
    desc: String(request.description).trim().slice(0, 600),
    loc: String(request.approximateLocation).trim().slice(0, 180),
    ...(hasValidCoords
      ? { coords: { lat: request.coordinates.lat, lng: request.coordinates.lng } }
      : {}),
    ts: request.offlineCreatedAt || request.createdAt || new Date().toISOString(),
    origin: 'offline_qr',
    ...(version >= 2 ? { hops } : {}),
  };

  return {
    ...base,
    checksum: computeQrChecksum(base),
  };
}

export function validateQrString(rawText) {
  let parsedJson;
  try {
    parsedJson = typeof rawText === 'string' ? JSON.parse(rawText.trim()) : rawText;
  } catch {
    throw new Error('Scanned QR data is not a valid SignalBridge JSON payload.');
  }

  if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
    throw new Error('Invalid SignalBridge QR format.');
  }

  for (const key of Object.keys(parsedJson)) {
    if (FORBIDDEN_FIELDS.includes(key)) {
      throw new Error(`Rejected unsafe QR payload containing forbidden field: ${key}`);
    }
  }

  const result = qrPayloadSchema.safeParse(parsedJson);
  if (!result.success) {
    const firstIssue = result.error.issues?.[0];
    const fieldHint = firstIssue ? ` (${firstIssue.path.join('.')}: ${firstIssue.message})` : '';
    throw new Error(`QR payload failed structural validation${fieldHint}.`);
  }

  const payload = result.data;
  if (payload.checksum) {
    const expected = computeQrChecksum(payload);
    if (payload.checksum !== expected) {
      throw new Error('QR integrity checksum mismatch. Data may be corrupted.');
    }
  }

  return payload;
}

export async function generateQrDataUrl(request) {
  const payload = buildCompactQrPayload(request);
  const serialized = JSON.stringify(payload);
  const dataUrl = await QRCode.toDataURL(serialized, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#0D1B34',
      light: '#FFFFFF',
    },
  });
  return { payload, serialized, dataUrl };
}
