import { getOfflineDb } from './database';
import { getDeviceRelayAlias } from './deviceIdentity';
import { buildRelayEnvelope } from './relayProtocol';
import { ingestRelayedEnvelope } from './requestQueue';

const CHANNEL_NAME = 'signalbridge_mesh_v1';

/**
 * Genuine browser store-and-forward engine connecting:
 *  1) Same-origin tabs/PWA windows via BroadcastChannel (with explicit ACK receipts)
 *  2) Optional Local Shelter/Relief Gateway HTTP node (LAN endpoint if configured)
 * Never simulates external radio links.
 */
export function startPeerBroadcastMesh({ onPacketRelayed, onPacketReceived } = {}) {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }

  let channel;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
  } catch {
    return () => {};
  }

  let disposed = false;

  channel.onmessage = async (ev) => {
    if (disposed || !ev?.data) return;
    const msg = ev.data;
    const myAlias = await getDeviceRelayAlias();

    if (msg.type === 'SB_RELAY_PACKET' && msg.senderAlias !== myAlias && msg.envelope) {
      try {
        const res = await ingestRelayedEnvelope(msg.envelope, {
          channel: 'broadcast',
          senderAlias: msg.senderAlias,
        });
        if (res.status === 'imported' || res.status === 'duplicate') {
          channel.postMessage({
            type: 'SB_RELAY_ACK',
            requestId: msg.envelope.id,
            checksum: msg.envelope.checksum,
            receiverAlias: myAlias,
            timestamp: new Date().toISOString(),
          });
          onPacketReceived?.({
            requestId: msg.envelope.id,
            from: msg.senderAlias,
            status: res.status,
          });
        }
      } catch {
        // Ignore malformed packets safely
      }
    } else if (msg.type === 'SB_RELAY_ACK' && msg.receiverAlias !== myAlias) {
      try {
        const db = await getOfflineDb();
        const existing = await db.get('requests', msg.requestId);
        if (
          existing &&
          existing.syncStatus === 'pending_sync' &&
          msg.checksum === existing.checksum
        ) {
          const alreadyHasPeer = existing.relayHistory?.some(
            (r) => r.deviceAlias === msg.receiverAlias
          );
          if (!alreadyHasPeer) {
            existing.deliveryState = 'RELAYED_TO_DEVICE';
            existing.relayHistory = [
              ...(existing.relayHistory || []),
              {
                deviceAlias: msg.receiverAlias,
                channel: 'broadcast',
                relayedAt: msg.timestamp,
                hopNumber: (existing.relayHistory?.length || 0) + 1,
                acknowledgedByDevice: true,
              },
            ];
            existing.acknowledgementHistory = [
              ...(existing.acknowledgementHistory || []),
              {
                actorName: msg.receiverAlias,
                actorRole: 'peer_context',
                action: 'received',
                timestamp: msg.timestamp,
                notes: 'Local cross-context PWA store confirmed receipt.',
              },
            ];
            existing.updatedAt = new Date().toISOString();
            await db.put('requests', existing);
            await db.add('relayLogs', {
              requestId: msg.requestId,
              event: 'PEER_ACK_RECEIVED',
              deviceAlias: msg.receiverAlias,
              hopCount: existing.hopCount || 0,
              timestamp: msg.timestamp,
            });
            onPacketRelayed?.(msg);
          }
        }
      } catch {
        // Ignore DB error silently
      }
    }
  };

  return () => {
    disposed = true;
    try {
      channel.close();
    } catch {
      // noop
    }
  };
}

export async function broadcastPendingToLocalPeers(request, waitMs = 900) {
  if (typeof BroadcastChannel === 'undefined') {
    return {
      sent: false,
      delivered: false,
      relayed: false,
      acks: 0,
      channel: 'broadcast',
      reason: 'BroadcastChannel unsupported in this browser environment.',
    };
  }
  const myAlias = await getDeviceRelayAlias();
  const envelope = buildRelayEnvelope(request, 'broadcast');
  const ch = new BroadcastChannel(CHANNEL_NAME);
  const ackAliases = new Set();

  const waitPromise = new Promise((resolve) => {
    const onMsg = (ev) => {
      const m = ev?.data;
      if (
        m?.type === 'SB_RELAY_ACK' &&
        m.requestId === envelope.id &&
        m.checksum === envelope.checksum &&
        m.receiverAlias &&
        m.receiverAlias !== myAlias
      ) {
        ackAliases.add(m.receiverAlias);
      }
    };
    ch.addEventListener('message', onMsg);
    setTimeout(() => {
      ch.removeEventListener('message', onMsg);
      try {
        ch.close();
      } catch {
        // ignore close error
      }
      resolve(ackAliases.size);
    }, waitMs);
  });

  ch.postMessage({
    type: 'SB_RELAY_PACKET',
    senderAlias: myAlias,
    envelope,
  });

  const acks = await waitPromise;
  const relayed = acks > 0;
  return {
    sent: true,
    delivered: relayed,
    relayed,
    acks,
    channel: CHANNEL_NAME,
    envelope,
    reason: relayed
      ? `Confirmed ACK from ${acks} peer SignalBridge context(s).`
      : 'No other SignalBridge tab/window responded with an ACK. Packet stays queued locally in IndexedDB.',
  };
}

/**
 * Attempts transfer to a Shelter / Relief Center LAN Gateway endpoint when reachable.
 * Requires real HTTP 200 ACK from gateway host; never fakes delivery.
 */
export async function relayToLocalShelterGateway(request, gatewayUrlOrBase) {
  if (!gatewayUrlOrBase) {
    return { delivered: false, relayed: false, reason: 'No local shelter gateway URL configured.' };
  }
  const cleanBase = String(gatewayUrlOrBase).trim().replace(/\/$/, '');
  const endpoint = cleanBase.endsWith('/api/relay/gateway')
    ? cleanBase
    : `${cleanBase}/api/relay/gateway`;
  const envelope = buildRelayEnvelope(request, 'shelter_gateway');
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ payload: envelope, source: 'shelter_gateway' }),
      signal: AbortSignal.timeout(4500),
    });
    if (!resp.ok) {
      return {
        delivered: false,
        relayed: false,
        gatewayUrl: endpoint,
        reason: `Gateway returned HTTP ${resp.status}.`,
      };
    }
    const json = await resp.json();
    const resStatus = json?.data?.result?.status;
    const acked = resStatus === 'synced' || resStatus === 'duplicate';
    return {
      delivered: acked,
      relayed: acked,
      gatewayUrl: endpoint,
      status: resStatus,
      channel: 'shelter_gateway',
      reason: acked
        ? 'Shelter gateway confirmed receipt.'
        : json?.message || 'Gateway did not confirm receipt.',
    };
  } catch (err) {
    return {
      delivered: false,
      relayed: false,
      gatewayUrl: endpoint,
      channel: 'shelter_gateway',
      reason: err?.message || 'Shelter gateway unreachable.',
    };
  }
}
