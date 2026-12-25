import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractStructuredVoiceRequest } from '../src/features/voice-assistant/voiceParser.js';
import { buildCompactQrPayload, validateQrString } from '../src/offline/qrService.js';

describe('Frontend Voice Parser & Multi-Hop QR Payload Integrity', () => {
  it('extracts emergency category and location from English and Tamil transcripts', () => {
    const enRes = extractStructuredVoiceRequest(
      'Need insulin and doctor urgently near Velachery School'
    );
    assert.equal(enRes.category, 'medical');
    assert.equal(enRes.approximateLocation, 'Velachery School');

    const taRes = extractStructuredVoiceRequest('எங்கள் பகுதியில் குடிநீர் மற்றும் தண்ணீர் தேவை');
    assert.equal(taRes.category, 'water');
  });

  it('builds and validates multi-hop v2 QR payloads and rejects PII/checksum tampering', () => {
    const payload = buildCompactQrPayload({
      requestId: '42f04627-20da-4246-a144-cdb00a5c1323',
      category: 'water',
      description: '13 members in 3rd floor',
      approximateLocation: 'Coimbatore Ward 4',
      coordinates: {},
      offlineCreatedAt: '2026-12-21T09:42:38.575Z',
      hops: [
        { d: 'SB-DEV1', t: '2026-12-21T09:42:38.575Z' },
        { d: 'SB-DEV2', t: '2026-12-21T09:45:00.000Z' },
      ],
    });

    assert.equal(payload.v, 2);
    assert.equal(payload.coords, undefined);
    const validated = validateQrString(JSON.stringify(payload));
    assert.equal(validated.hops.length, 2);

    assert.throws(() => validateQrString(JSON.stringify({ ...payload, password: 'secret' })));
    assert.throws(() => validateQrString(JSON.stringify({ ...payload, checksum: '0000000000000000' })));
  });
});
