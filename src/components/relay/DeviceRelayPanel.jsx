import React, { useMemo, useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  Clock3,
  Radio,
  Router,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useNetwork } from '../../contexts/NetworkContext';
import { StatusBadge } from '../common/StatusBadge';
import { DELIVERY_STATES } from '../../offline/requestQueue';
import { API_BASE_URL } from '../../config/apiConfig';

const DELIVERY_STAGES = [
  { key: DELIVERY_STATES.SAVED_LOCALLY, label: 'Saved Locally' },
  { key: DELIVERY_STATES.WAITING_FOR_CONNECTION, label: 'Waiting for Link' },
  { key: DELIVERY_STATES.RELAY_AVAILABLE, label: 'Relay Ready' },
  { key: DELIVERY_STATES.RELAYED_TO_DEVICE, label: 'Relayed to Peer' },
  { key: DELIVERY_STATES.SYNCED_TO_SERVER, label: 'Synced to Server' },
  { key: DELIVERY_STATES.RECEIVED_BY_RESPONDER, label: 'Responder Ack' },
];

export function DeviceRelayPanel({ request, onRelayed }) {
  const {
    isOnline,
    bleCapability,
    relayViaBle,
    relayViaLocalBroadcast,
    relayViaShelterGateway,
  } = useNetwork();

  const [gatewayUrl, setGatewayUrl] = useState(
    () => (API_BASE_URL ? `${API_BASE_URL}/relay/gateway` : '')
  );
  const [busyAction, setBusyAction] = useState('');
  const [statusFeedback, setStatusFeedback] = useState(null);

  const deliveryState =
    request?.deliveryState ||
    (request?.syncStatus === 'synced'
      ? DELIVERY_STATES.SYNCED_TO_SERVER
      : isOnline
      ? DELIVERY_STATES.RELAY_AVAILABLE
      : DELIVERY_STATES.WAITING_FOR_CONNECTION);

  const currentStageIndex = useMemo(() => {
    const idx = DELIVERY_STAGES.findIndex((s) => s.key === deliveryState);
    return idx >= 0 ? idx : 0;
  }, [deliveryState]);

  if (!request) return null;

  const handleBroadcastRelay = async () => {
    setBusyAction('broadcast');
    setStatusFeedback(null);
    try {
      const res = await relayViaLocalBroadcast(request);
      if (res?.relayed || res?.delivered) {
        setStatusFeedback({
          ok: true,
          message: `Broadcast ACK confirmed by ${res.acks} local SignalBridge peer context(s) over channel ${res.channel}.`,
        });
        onRelayed?.();
      } else {
        setStatusFeedback({
          ok: false,
          message:
            res?.reason ||
            'No peer SignalBridge browser window responded with an ACK. Packet stays safely stored in IndexedDB.',
        });
      }
    } catch (err) {
      setStatusFeedback({
        ok: false,
        message: err?.message || 'Broadcast relay check failed.',
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleBleRelay = async () => {
    setBusyAction('ble');
    setStatusFeedback(null);
    try {
      const res = await relayViaBle(request);
      if (res?.relayed || res?.delivered) {
        setStatusFeedback({
          ok: true,
          message: `Web Bluetooth GATT ACK confirmed by device "${res.deviceName || res.peerName || 'Nearby Relay'}".`,
        });
        onRelayed?.();
      } else {
        setStatusFeedback({
          ok: false,
          message:
            res?.reason ||
            'Bluetooth transfer did not complete with an explicit ACK. Request remains saved locally.',
        });
      }
    } catch (err) {
      setStatusFeedback({
        ok: false,
        message: err?.message || 'Web Bluetooth transfer cancelled or unsupported on this device.',
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleGatewayRelay = async () => {
    setBusyAction('gateway');
    setStatusFeedback(null);
    try {
      const res = await relayViaShelterGateway(request, gatewayUrl);
      if (res?.relayed || res?.delivered) {
        setStatusFeedback({
          ok: true,
          message: `Shelter gateway acknowledged envelope (${res.gatewayUrl || gatewayUrl}).`,
        });
        onRelayed?.();
      } else {
        setStatusFeedback({
          ok: false,
          message:
            res?.reason ||
            'Shelter gateway unreachable or rejected packet. Request remains safely stored in IndexedDB.',
        });
      }
    } catch (err) {
      setStatusFeedback({
        ok: false,
        message: err?.message || 'Shelter gateway relay failed.',
      });
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-sb-navy">
            <Radio className="h-5 w-5 text-sb-blue" /> Offline Delivery & Device Relay Status
          </h3>
          <p className="text-xs text-sb-muted">
            Automatic store-and-forward engine • Honest delivery tracking (never marks Delivered without real ACK)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={deliveryState} namespace="deliveryStates" />
          <StatusBadge value={request.syncStatus || 'pending_sync'} />
        </div>
      </div>

      {/* Honest Delivery Pipeline */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {DELIVERY_STAGES.map((stage, idx) => {
          const reached = idx <= currentStageIndex;
          return (
            <div
              key={stage.key}
              className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                reached
                  ? 'border-sky-300 bg-sky-50 text-sb-navy'
                  : 'border-slate-200 bg-slate-50 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span>0{idx + 1}</span>
                {reached ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-sb-blue" />
                ) : (
                  <Clock3 className="h-3.5 w-3.5 text-slate-300" />
                )}
              </div>
              <p className="mt-1 leading-tight">{stage.label}</p>
            </div>
          );
        })}
      </div>

      {/* Incident Envelope Metadata */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
        <div>
          <span className="font-semibold text-sb-muted">Incident ID</span>
          <p className="mt-0.5 font-mono font-bold text-sb-navy">{request.requestId}</p>
        </div>
        <div>
          <span className="font-semibold text-sb-muted">Hops Recorded</span>
          <p className="mt-0.5 font-bold text-sb-navy">{request.hopCount || 0} device hop(s)</p>
        </div>
        <div>
          <span className="font-semibold text-sb-muted">Expiry Window (TTL)</span>
          <p className="mt-0.5 font-semibold text-sb-navy">
            {request.expiresAt ? new Date(request.expiresAt).toLocaleString() : '48h store-and-forward'}
          </p>
        </div>
      </div>

      {/* Genuine D2D Channels */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={handleBleRelay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sb-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sb-midnight disabled:opacity-60"
          >
            <Bluetooth className="h-4 w-4 text-sb-sky" />
            {busyAction === 'ble' ? 'Pairing BLE GATT...' : 'Relay via Web Bluetooth GATT'}
          </button>

          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={handleBroadcastRelay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-sb-navy transition hover:bg-slate-50 disabled:opacity-60"
          >
            <Radio className="h-4 w-4 text-sb-blue" />
            {busyAction === 'broadcast' ? 'Probing Local Windows...' : 'Relay to Local Browser Peers'}
          </button>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sb-navy shrink-0">
            <Router className="h-4 w-4 text-sb-blue" />
            <span>Shelter Gateway URL:</span>
          </div>
          <input
            type="url"
            value={gatewayUrl}
            onChange={(e) => setGatewayUrl(e.target.value)}
            placeholder="http://192.168.x.x:5000/api/relay/gateway"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono"
          />
          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={handleGatewayRelay}
            className="rounded-lg bg-sb-blue px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-60 shrink-0"
          >
            {busyAction === 'gateway' ? 'Transmitting...' : 'Send to Gateway'}
          </button>
        </div>
      </div>

      {/* Status Feedback */}
      {statusFeedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
            statusFeedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
        >
          {statusFeedback.ok ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sb-success" />
          ) : (
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-sb-amber" />
          )}
          <span>{statusFeedback.message}</span>
        </div>
      )}

      {/* Honest Browser Hardware Notice */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-sb-muted">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <span>
          <strong>Web Platform Boundary ({bleCapability?.supported ? 'Web Bluetooth Ready' : 'BLE Scan Unavailable Here'}):</strong>{' '}
          {bleCapability?.reason ||
            'Standard web browsers cannot advertise in the background or use Wi-Fi Direct directly.'}{' '}
          When no peer gateway responds, requests stay safely stored in IndexedDB and sync automatically on reconnection. For continuous background BLE / Wi-Fi Direct D2D hopping, use the companion Android Kotlin module in <code className="font-mono">android/</code>.
        </span>
      </div>
    </div>
  );
}

export default DeviceRelayPanel;
