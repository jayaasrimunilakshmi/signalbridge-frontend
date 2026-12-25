import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Mic,
  Package,
  PlusCircle,
  Radio,
  RefreshCw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useSocket } from '../../contexts/SocketContext';
import { citizenService } from '../../services/citizenService';
import { getRelayOverview } from '../../offline/requestQueue';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/DashboardPrimitives';
import { useToast } from '../../contexts/ToastContext';
import floodCycloneImg from '../../assets/images/photos/flood-cyclone-aerial.webp';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isOnline, pendingCount, syncing, lastSyncSummary, triggerSync } = useNetwork();
  const { notifications, unreadCount, browserPerm, acknowledgeNotification, enableBrowserNotifications } =
    useSocket();
  const toast = useToast();

  const [summary, setSummary] = useState(null);
  const [relayInfo, setRelayInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const relay = await getRelayOverview().catch(() => null);
      setRelayInfo(relay);

      if (isOnline && user) {
        const data = await citizenService.getDashboardSummary();
        setSummary(data);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load latest cloud dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [isOnline, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSync = async () => {
    await triggerSync();
    await loadData();
    toast.info('Citizen queue refreshed.');
  };

  const totals = summary?.totals || {
    totalRequests: 0,
    pendingRequests: 0,
    inProgressRequests: 0,
    completedRequests: 0,
  };

  const offlineSavedCount = relayInfo?.requests?.length || 0;

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
              Citizen Portal • {user?.name}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">{t('citizen.dashboardTitle')}</h1>
            <p className="mt-1 text-sm text-slate-300">{t('citizen.dashboardSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/citizen/create"
            className="flex items-center gap-3 rounded-xl bg-sb-red p-4 font-bold text-white shadow-sm transition hover:bg-rose-600"
          >
            <PlusCircle className="h-6 w-6 shrink-0" />
            <span className="text-sm">{t('citizen.createRequest')} (SOS)</span>
          </Link>
          <Link
            to="/citizen/offline"
            className="flex items-center gap-3 rounded-xl border border-amber-400/40 bg-amber-500/20 p-4 font-bold text-amber-200 transition hover:bg-amber-500/30"
          >
            <WifiOff className="h-6 w-6 shrink-0" />
            <span className="text-sm">
              {t('citizen.offlineRequests')} ({pendingCount})
            </span>
          </Link>
          <Link
            to="/citizen/relay-network"
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 font-bold text-white transition hover:bg-white/20"
          >
            <Radio className="h-6 w-6 shrink-0 text-sb-sky" />
            <span className="text-sm">{t('citizen.relayHub')}</span>
          </Link>
          <Link
            to="/citizen/voice-assistant"
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 font-bold text-white transition hover:bg-white/20"
          >
            <Mic className="h-6 w-6 shrink-0 text-sb-success" />
            <span className="text-sm">Voice SOS (EN / தமிழ்)</span>
          </Link>
        </div>
      </div>

      {/* Emergency Safety Instructions & Official Helpline Guidance */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card md:grid-cols-12 md:items-center">
        <div className="md:col-span-4 overflow-hidden rounded-xl border border-slate-200">
          <img
            src={floodCycloneImg}
            alt="Aerial view of coastal flooding during Cyclone Nilam showing residential access zones"
            loading="lazy"
            decoding="async"
            className="aspect-[16/9] w-full object-cover"
          />
        </div>
        <div className="md:col-span-8 space-y-2 text-xs text-sb-muted">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-sb-navy">
              <ShieldAlert className="h-4 w-4 text-sb-red" /> Citizen Emergency Safety Protocol
            </span>
            {browserPerm !== 'granted' && (
              <button
                type="button"
                onClick={enableBrowserNotifications}
                className="inline-flex items-center gap-1 rounded-lg bg-sb-navy px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sb-midnight"
              >
                <Bell className="h-3 w-3" /> Enable Responder Update Alerts
              </button>
            )}
          </div>
          <p className="text-sb-text leading-relaxed">
            <strong>What this dashboard does:</strong> Submit one SOS online or offline, track
            which Police / Ambulance / Rescue / Volunteer team responded, and read safe shelter
            alerts. Move to higher ground and dial <strong>112 / 108 / 100</strong> for immediate
            life-threatening emergencies.
          </p>
          <p className="text-xs font-medium text-sb-blue">
            இது எதற்கு: அவசர உதவியை உடனே கோரவும், உங்கள் கோரிக்கையை எந்த மீட்புக் குழு ஏற்றது என்பதை அறியவும் பயன்படுகிறது.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Real KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total Requests" value={totals.totalRequests} loading={loading} accentClass="text-sb-navy" />
        <KpiCard label="Pending Requests" value={totals.pendingRequests} loading={loading} accentClass="text-sb-amber" />
        <KpiCard label="Completed Requests" value={totals.completedRequests} loading={loading} accentClass="text-sb-success" />
        <KpiCard label="Offline Saved Requests" value={offlineSavedCount} loading={false} accentClass="text-sb-blue" />
      </div>

      {/* Offline Synchronization & D2D Relay Status */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <RefreshCw className="h-4 w-4 text-sb-blue" /> Offline Synchronization Status
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                pendingCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {pendingCount > 0 ? `${pendingCount} Pending Sync` : 'All Synced'}
            </span>
          </div>
          <p className="mt-2 text-xs text-sb-muted">
            {isOnline
              ? 'Device is online. Offline items synchronize automatically or via manual trigger.'
              : 'Device is offline. Requests saved locally in IndexedDB stay ready for Web Bluetooth, BroadcastChannel peers, or Shelter Gateways.'}
          </p>
          {lastSyncSummary && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-sb-success font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" /> Last batch: {lastSyncSummary.synced} synced,{' '}
              {lastSyncSummary.duplicate} duplicate(s)
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSync}
              disabled={!isOnline || syncing || pendingCount === 0}
              className="rounded-xl bg-sb-navy px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Sync Pending Now'}
            </button>
            <Link
              to="/citizen/offline"
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-sb-text hover:bg-slate-50"
            >
              Open Offline Queue
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <GitBranch className="h-4 w-4 text-sb-amber" /> Device Relay &amp; Acknowledgements ({unreadCount} new)
            </h2>
            <code className="rounded bg-slate-100 px-2 py-0.5 text-xs font-mono text-sb-navy">
              {relayInfo?.deviceAlias || 'SB-LOCAL'}
            </code>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-sb-bg p-2.5">
              <p className="text-lg font-extrabold text-sb-navy">
                {relayInfo?.stats?.locallyCreated ?? 0}
              </p>
              <p className="text-sb-muted">Saved Locally</p>
            </div>
            <div className="rounded-xl bg-sb-bg p-2.5">
              <p className="text-lg font-extrabold text-sb-blue">
                {relayInfo?.stats?.relayed ?? 0}
              </p>
              <p className="text-sb-muted">D2D Relayed</p>
            </div>
            <div className="rounded-xl bg-sb-bg p-2.5">
              <p className="text-lg font-extrabold text-sb-success">
                {relayInfo?.stats?.synced ?? 0}
              </p>
              <p className="text-sb-muted">Cloud Synced</p>
            </div>
          </div>
          {notifications[0] && !notifications[0].acknowledgedAt && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs">
              <span className="font-semibold text-sb-navy truncate">
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-sb-blue" />
                {notifications[0].title}
              </span>
              <button
                type="button"
                onClick={() => acknowledgeNotification(notifications[0].notificationId)}
                className="shrink-0 rounded-lg bg-sb-navy px-2.5 py-1 text-[11px] font-bold text-white"
              >
                Mark Seen
              </button>
            </div>
          )}
          <Link
            to="/citizen/relay-network"
            className="mt-3 inline-block text-xs font-bold text-sb-blue hover:underline"
          >
            Inspect D2D Relay &amp; Shelter Gateway History →
          </Link>
        </div>
      </div>

      {/* Recent Requests & Request Status Tracking + Alerts & Nearby Resources */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <ClipboardList className="h-5 w-5 text-sb-blue" /> Recent Requests & Status Tracking
            </h2>
            <Link to="/citizen/requests" className="text-xs font-semibold text-sb-blue hover:underline">
              View All →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ) : !summary?.recentRequests?.length ? (
              <p className="text-sm text-sb-muted">{t('common.noData')}</p>
            ) : (
              summary.recentRequests.map((req) => (
                <Link
                  key={req.requestId}
                  to={`/citizen/requests/${req.requestId}`}
                  className="block rounded-xl border border-slate-200 p-3.5 transition hover:border-sb-blue"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-sb-navy">
                      {t(`categories.${req.category}`)}
                    </span>
                    <div className="flex gap-1.5">
                      <StatusBadge value={req.status} />
                      <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-sb-text">{req.description}</p>
                  <p className="mt-1 text-xs text-sb-muted">{req.approximateLocation}</p>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <BellRing className="h-4 w-4 text-sb-red" /> Emergency Alerts
            </h2>
            <Link
              to="/citizen/emergency-alerts"
              className="text-xs font-semibold text-sb-blue hover:underline"
            >
              All →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!summary?.activeAlerts?.length ? (
              <p className="text-xs text-sb-muted">No active coordinator alerts right now.</p>
            ) : (
              summary.activeAlerts.map((alert) => (
                <div
                  key={alert.alertId}
                  className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-amber-950">
                    <span className="uppercase">{alert.severity}</span>
                    <span>{alert.zone}</span>
                  </div>
                  <p className="mt-1 font-semibold text-sb-navy">{alert.title}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <Package className="h-4 w-4 text-sb-success" /> Nearby Resources
            </h2>
            <Link to="/resources" className="text-xs font-semibold text-sb-blue hover:underline">
              Browse →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!summary?.nearbyResources?.length ? (
              <p className="text-xs text-sb-muted">No verified resources published yet.</p>
            ) : (
              summary.nearbyResources.map((res) => (
                <div
                  key={res.resourceId}
                  className="rounded-xl border border-slate-200 bg-sb-bg p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sb-navy">{res.title}</span>
                    <StatusBadge value={res.availabilityStatus} />
                  </div>
                  <p className="mt-1 text-sb-muted">
                    {res.quantity} {res.unit} • {res.approximateLocation}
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
