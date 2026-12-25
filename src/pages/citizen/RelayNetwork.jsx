import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bluetooth,
  GitBranch,
  PlusCircle,
  Radio,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getRelayOverview } from '../../offline/requestQueue';
import { useNetwork } from '../../contexts/NetworkContext';
import { useAuth } from '../../contexts/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DeviceRelayPanel } from '../../components/relay/DeviceRelayPanel';
import { EmptyState } from '../../components/common/EmptyState';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function RelayNetwork() {
  const { user } = useAuth();
  const { isOnline, syncing, bleCapability, triggerSync, refreshPendingCount } = useNetwork();
  const [overview, setOverview] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await getRelayOverview();
      setOverview(data);
    } catch {
      setOverview({
        deviceAlias: 'SB-LOCAL',
        stats: { locallyCreated: 0, relayed: 0, pendingSync: 0, synced: 0, totalHopsObserved: 0 },
        requests: [],
        relayLogs: [],
      });
    }
    await refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSync = async () => {
    await triggerSync();
    await load();
  };

  const stats = overview?.stats || {
    locallyCreated: 0,
    relayed: 0,
    pendingSync: 0,
    synced: 0,
    totalHopsObserved: 0,
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sb-sky">
              <GitBranch className="h-3.5 w-3.5" /> Store-and-Forward D2D & Gateway Relay Console
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">Offline D2D Relay Network</h1>
            <p className="mt-1 text-sm text-slate-300">
              Device Relay ID:{' '}
              <code className="rounded bg-white/10 px-2 py-0.5 font-mono text-sb-sky">
                {overview?.deviceAlias || 'Loading...'}
              </code>{' '}
              • Connection:{' '}
              <span className={isOnline ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                {isOnline ? 'Online (Cloud Sync Ready)' : 'Offline (Store-and-Forward Active)'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/citizen/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sb-amber px-3.5 py-2 text-xs font-bold text-sb-navy hover:bg-amber-400"
            >
              <PlusCircle className="h-4 w-4" /> Create Request
            </Link>
            <button
              type="button"
              onClick={handleSync}
              disabled={!isOnline || !user || syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Pending'}
            </button>
          </div>
        </div>
      </div>

      {/* Honest Device-to-Device Capability Summary */}
      <ModuleContextBanner
        photoKey="floodRoadway"
        badge="Mesh & Shelter Relay"
        title="Move Trapped SOS Packets Out of Dead Zones"
        purpose="Use nearby Web Bluetooth GATT devices, local browser peer windows, or relief shelter Wi-Fi LAN Gateways to carry SHA-256 verified SOS packets toward an online uplink."
        tamilSummary="இது எதற்கு: இணையம் இல்லாத பகுதியில் இருந்து அருகிலுள்ள சாதனம் அல்லது முகாம் நுழைவாயில் வழியாக அவசர செய்தியை வெளியே அனுப்ப."
        highlights={['Zero PII in Transit Packets', 'Explicit Peer ACK Receipts', 'Android BLE / Wi-Fi Direct Ready']}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sb-amber" />
          <div>
            <strong>Zero-Fake-Delivery Rule:</strong> Relay payloads use SHA-256 checksums, 48h expiry,
            and zero PII. Status never switches to <em>Relayed to Device</em> or <em>Synced</em> without a
            verified peer GATT/Broadcast/Gateway ACK. All relayed requests still require Responder
            verification.
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sb-navy">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-sb-blue" />
          <div>
            <strong>Platform Channels ({bleCapability?.supported ? 'Web BLE Capable' : 'Browser Fallback Mode'}):</strong>{' '}
            Uses IndexedDB + <code className="font-mono">BroadcastChannel</code> peer relay, Shelter
            Gateway HTTP upload, and Web Bluetooth GATT where supported. Continuous background BLE &amp;
            Wi-Fi Direct require the native Android companion module (<code className="font-mono">android/</code>).
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Locally Created</p>
          <p className="mt-1 text-2xl font-extrabold text-sb-navy">{stats.locallyCreated}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">D2D Relayed</p>
          <p className="mt-1 text-2xl font-extrabold text-sb-blue">{stats.relayed}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Pending Sync</p>
          <p className="mt-1 text-2xl font-extrabold text-sb-amber">{stats.pendingSync}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Cloud Synced</p>
          <p className="mt-1 text-2xl font-extrabold text-sb-success">{stats.synced}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Web Bluetooth</p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold">
            {bleCapability?.supported ? (
              <span className="inline-flex items-center gap-1 text-sb-blue">
                <Bluetooth className="h-4 w-4" /> GATT Ready
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <WifiOff className="h-4 w-4" /> Browser N/A
              </span>
            )}
          </div>
        </div>
      </div>

      {selectedRequest && <DeviceRelayPanel request={selectedRequest} onRelayed={load} />}

      {/* Multi-Hop Request Chains */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-sb-navy">
            Active Relay Payloads ({overview?.requests?.length || 0})
          </h2>

          {!overview?.requests?.length ? (
            <EmptyState
              icon={GitBranch}
              title="No requests in local relay queue"
              description="Create an offline request or receive a forwarded envelope over BroadcastChannel / BLE / Gateway to inspect the relay chain."
            />
          ) : (
            overview.requests.map((req) => (
              <div
                key={req.requestId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-sb-navy px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                      {req.category}
                    </span>
                    <StatusBadge
                      value={req.deliveryState || 'WAITING_FOR_CONNECTION'}
                      namespace="deliveryStates"
                    />
                    <StatusBadge value={req.syncStatus} />
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-sb-blue">
                      Hops: {req.hopCount || 0}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-sb-muted">
                    {req.requestId.slice(0, 8)}...
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-sb-text">{req.description}</p>
                <p className="mt-1 text-xs text-sb-muted">Location: {req.approximateLocation}</p>

                {/* Hop Chain Visualization */}
                {req.hops?.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                    <span className="font-bold text-sb-navy">Relay Path:</span>
                    {req.hops.map((hop, idx) => (
                      <React.Fragment key={`${hop.d}-${idx}`}>
                        {idx > 0 && <ArrowRight className="h-3 w-3 text-slate-400" />}
                        <span className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-sb-navy border border-slate-200">
                          {hop.d}
                          {hop.c ? ` (${hop.c})` : ''}
                        </span>
                      </React.Fragment>
                    ))}
                    {req.syncStatus === 'synced' && (
                      <>
                        <ArrowRight className="h-3 w-3 text-sb-success" />
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          Server Synced
                        </span>
                      </>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRequest(req)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-sb-midnight"
                  >
                    <Radio className="h-3.5 w-3.5" /> Transmit via D2D / Shelter Gateway
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Local Relay Audit Timeline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card h-fit">
          <h2 className="text-base font-bold text-sb-navy">Local Relay History</h2>
          <p className="mt-0.5 text-xs text-sb-muted">Recorded in IndexedDB on this device</p>
          <div className="mt-4 space-y-3">
            {!overview?.relayLogs?.length ? (
              <p className="text-xs text-sb-muted">No relay events recorded yet.</p>
            ) : (
              overview.relayLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-sb-navy">
                    <span>{log.event}</span>
                    <span className="font-mono text-[11px] text-sb-blue">{log.deviceAlias}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-sb-muted">
                    Req: {String(log.requestId).slice(0, 8)}... • Hops: {log.hopCount}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
