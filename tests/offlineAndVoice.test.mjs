import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractStructuredVoiceRequest } from '../src/features/voice-assistant/voiceParser.js';
import { buildRelayEnvelope, validateRelayEnvelope } from '../src/offline/relayProtocol.js';
import {
  OFFLINE_NOTIF_EVENT,
  recordOfflineNotification,
  showSystemNotification,
} from '../src/offline/offlineNotificationStore.js';

describe('Frontend Voice Parser & Store-and-Forward Relay Envelope Integrity', () => {
  it('extracts emergency category and location from English and Tamil transcripts', () => {
    const enRes = extractStructuredVoiceRequest(
      'Need insulin and doctor urgently near Velachery School'
    );
    assert.equal(enRes.category, 'medical');
    assert.equal(enRes.approximateLocation, 'Velachery School');

    const taRes = extractStructuredVoiceRequest('எங்கள் பகுதியில் குடிநீர் மற்றும் தண்ணீர் தேவை');
    assert.equal(taRes.category, 'water');
  });

  it('builds and validates device-to-device relay envelopes and rejects PII, expiry, and tampering', () => {
    const now = new Date().toISOString();
    const futureExpiry = new Date(Date.now() + 3600 * 1000).toISOString();

    const envelope = buildRelayEnvelope(
      {
        requestId: '42f04627-20da-4246-a144-cdb00a5c1323',
        category: 'rescue',
        description: '4 stranded on roof near Adyar canal',
        approximateLocation: 'Adyar Canal Ward 4',
        priority: 'high',
        coordinates: {},
        offlineCreatedAt: now,
        expiresAt: futureExpiry,
        hops: [
          { d: 'SB-DEV1', t: now, ch: 'ble_gatt' },
          { d: 'SB-DEV2', t: futureExpiry, ch: 'wifi_direct' },
        ],
      },
      'ble_gatt'
    );

    assert.equal(envelope.v, 2);
    assert.equal(envelope.coords, undefined);
    const validated = validateRelayEnvelope(JSON.stringify(envelope));
    assert.equal(validated.hops.length, 2);

    assert.throws(() => validateRelayEnvelope(JSON.stringify({ ...envelope, password: 'secret' })));
    assert.throws(() =>
      validateRelayEnvelope(JSON.stringify({ ...envelope, checksum: '0000000000000000' }))
    );
    assert.throws(() =>
      validateRelayEnvelope(
        JSON.stringify({
          ...envelope,
          expiresAt: new Date(Date.now() - 60000).toISOString(),
        })
      )
    );
  });

  it('safely handles offline notification recording and system alert fallback without DOM/SW errors', async () => {
    assert.equal(OFFLINE_NOTIF_EVENT, 'sb:notifications-updated');
    const fired = await showSystemNotification('Test', 'Offline body');
    assert.equal(fired, false);

    const entry = await recordOfflineNotification({
      incidentId: '42f04627-20da-4246-a144-cdb00a5c1323',
      title: 'Offline Test Alert',
      body: 'Saved locally in IndexedDB',
      priority: 'high',
      fireOsNotification: false,
    });
    assert.equal(entry.title, 'Offline Test Alert');
    assert.equal(entry.isOfflineLocal, true);
    assert.ok(String(entry.notificationId).startsWith('local-'));
  });
});
