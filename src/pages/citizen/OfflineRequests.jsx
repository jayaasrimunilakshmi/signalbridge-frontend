import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  GitBranch,
  PlusCircle,
  Radio,
  RefreshCw,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { listOfflineRequests, removeOfflineRequest } from '../../offline/requestQueue';
import { useNetwork } from '../../contexts/NetworkContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { DeviceRelayPanel } from '../../components/relay/DeviceRelayPanel';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function OfflineRequests() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const toast = useToast();
  const { isOnline, syncing, triggerSync, lastSyncSummary, lastSyncError, refreshPendingCount } =
    useNetwork();
  const {
    notifications,
    unreadCount,
    browserPerm,
    acknowledgeNotification,
    enableBrowserNotifications,
  } = useSocket();

  const [items, setItems] = useState([]);
  const [selectedForRelay, setSelectedForRelay] = useState(null);

  const load = useCallback(async () => {
    const data = await listOfflineRequests();
    setItems(data);
    await refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSync = async () => {
    await triggerSync();
    await load();
  };

  const handleDelete = async (requestId) => {
    await removeOfflineRequest(requestId);
    if (selectedForRelay?.requestId === requestId) setSelectedForRelay(null);
    toast.info('Removed offline request from device storage.');
    await load();
  };

  return (
    <div className="w-full space-y-6">
      <ModuleContextBanner
        photoKey="floodRoadway"
        badge="Offline Storage Vault"
        title="Durable 48-Hour Offline SOS Storage & Local Alerts"
        purpose="Even when cellular towers fail completely, every emergency request created on your phone stays encrypted-ready inside local browser storage and auto-syncs the moment connection returns."
        tamilSummary="இது எதற்கு: நெட்வொர்க் இல்லாதபோது பதிவு செய்த கோரிக்கைகள் 48 மணி நேரம் பாதுகாப்பாக சேமிக்கப்பட்டு சிக்னல் வந்தவுடன் தானாக அனுப்பப்படும்."
        highlights={['Survives Browser Restart', 'Honest Delivery States', 'One-Tap D2D Forwarding']}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">Offline Request Queue & Auto-Sync</h1>
          <p className="text-sm text-sb-muted">
            Stored locally in IndexedDB with 48h store-and-forward TTL. Relay automatically over
            supported device channels or sync when reconnected.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/citizen/create"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sb-amber px-3.5 py-2 text-xs font-bold text-sb-navy hover:bg-amber-400"
          >
            <PlusCircle className="h-4 w-4" /> Create Offline Request
          </Link>
          <Link
            to="/citizen/relay-network"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-sb-navy hover:bg-slate-50"
          >
            <GitBranch className="h-4 w-4" /> D2D Relay Hub
          </Link>
          <button
            type="button"
            onClick={handleSync}
            disabled={!isOnline || !user || syncing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Pending Now'}
          </button>
        </div>
      </div>

      {!user && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
          You can create, store, and device-relay offline requests without signing in. To
          synchronize queued items to the multi-responder dispatch backend,{' '}
          <Link to="/login" className="font-bold underline">
            sign in when online
          </Link>
          .
        </div>
      )}

      {lastSyncSummary && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sb-success" />
          <span>
            Last sync: {lastSyncSummary.synced} synced, {lastSyncSummary.duplicate} duplicate(s),{' '}
            {lastSyncSummary.conflict} conflict(s), {lastSyncSummary.failed} failed.
          </span>
        </div>
      )}

      {lastSyncError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          {lastSyncError}
        </div>
      )}

      {selectedForRelay && <DeviceRelayPanel request={selectedForRelay} onRelayed={load} />}

      {/* Persistent Offline & Local Relay Notifications */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <Bell className="h-4 w-4 text-sb-blue" /> Offline &amp; D2D Relay Notifications ({unreadCount} unread)
            </h2>
            <p className="text-xs text-sb-muted">
              Persisted locally in IndexedDB — tracks offline SOS saves, peer Broadcast/BLE/Gateway ACKs, and network drops.
            </p>
          </div>
          {browserPerm !== 'granted' && browserPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={enableBrowserNotifications}
              className="rounded-xl bg-sb-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-sb-midnight"
            >
              Enable Browser Notifications
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="mt-2.5 text-xs text-sb-muted">No offline or relay notifications recorded yet.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {notifications.slice(0, 5).map((n) => (
              <div
                key={n.notificationId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <strong className="text-sb-navy">{n.title}:</strong> {n.body}
                  <span className="ml-2 text-[10px] text-sb-muted">
                    ({new Date(n.createdAt).toLocaleString()})
                  </span>
                </div>
                {n.acknowledgedAt ? (
                  <span className="font-bold text-sb-success">Seen</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => acknowledgeNotification(n.notificationId)}
                    className="rounded-lg bg-sb-navy px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Mark Seen
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={WifiOff}
          title="Offline queue is empty"
          description="Create an offline emergency request or receive a forwarded SignalBridge D2D envelope."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.requestId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-sb-navy px-2.5 py-1 text-xs font-bold text-white">
                    {t(`categories.${item.category}`)}
                  </span>
                  <StatusBadge
                    value={item.deliveryState || 'WAITING_FOR_CONNECTION'}
                    namespace="deliveryStates"
                  />
                  <StatusBadge value={item.syncStatus} />
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-sb-muted">
                    {item.source === 'd2d_relay' || item.source === 'ble_import'
                      ? 'Received via D2D Relay'
                      : 'Created Locally'}
                  </span>
                </div>
                <span className="font-mono text-xs text-sb-muted">
                  {item.requestId.slice(0, 8)}... •{' '}
                  {new Date(item.offlineCreatedAt).toLocaleString()}
                </span>
              </div>

              <p className="mt-3 text-sm text-sb-text">{item.description}</p>
              <p className="mt-1 text-xs text-sb-muted">Location: {item.approximateLocation}</p>

              {item.syncError && (
                <p className="mt-2 text-xs font-medium text-rose-700">Note: {item.syncError}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedForRelay(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-sb-midnight"
                >
                  <Radio className="h-3.5 w-3.5" /> Relay / Inspect Delivery State
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.requestId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-sb-muted hover:bg-slate-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove from Device
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
