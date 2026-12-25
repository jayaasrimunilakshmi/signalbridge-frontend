import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Package,
  PlusCircle,
  QrCode,
  RefreshCw,
  ScanLine,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { citizenService } from '../../services/citizenService';
import { getRelayOverview } from '../../offline/requestQueue';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isOnline, pendingCount, syncing, lastSyncSummary, triggerSync } = useNetwork();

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
            className="flex items-center gap-3 rounded-xl bg-sb-blue p-4 font-bold text-white transition hover:bg-blue-500"
          >
            <PlusCircle className="h-6 w-6 shrink-0" />
            <span className="text-sm">{t('citizen.createRequest')}</span>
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
            to="/citizen/qr-generate"
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 font-bold text-white transition hover:bg-white/20"
          >
            <QrCode className="h-6 w-6 shrink-0 text-sb-sky" />
            <span className="text-sm">{t('citizen.qrGenerator')}</span>
          </Link>
          <Link
            to="/citizen/qr-scan"
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 font-bold text-white transition hover:bg-white/20"
          >
            <ScanLine className="h-6 w-6 shrink-0 text-sb-success" />
            <span className="text-sm">{t('citizen.qrScanner')}</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Real KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Total Requests</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-navy">
            {loading ? '—' : totals.totalRequests}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Pending Requests</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-amber">
            {loading ? '—' : totals.pendingRequests}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Completed Requests</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-success">
            {loading ? '—' : totals.completedRequests}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Offline Saved Requests</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-blue">{offlineSavedCount}</p>
        </div>
      </div>

      {/* Offline Synchronization & QR Relay Status */}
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
              : 'Device is offline. Requests saved locally in IndexedDB can be transferred via QR.'}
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
              <GitBranch className="h-4 w-4 text-sb-amber" /> QR Relay Status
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
              <p className="text-sb-muted">Created</p>
            </div>
            <div className="rounded-xl bg-sb-bg p-2.5">
              <p className="text-lg font-extrabold text-sb-blue">
                {relayInfo?.stats?.relayed ?? 0}
              </p>
              <p className="text-sb-muted">QR Relayed</p>
            </div>
            <div className="rounded-xl bg-sb-bg p-2.5">
              <p className="text-lg font-extrabold text-sb-success">
                {relayInfo?.stats?.synced ?? 0}
              </p>
              <p className="text-sb-muted">Synced</p>
            </div>
          </div>
          <Link
            to="/citizen/relay-network"
            className="mt-3 inline-block text-xs font-bold text-sb-blue hover:underline"
          >
            Inspect Multi-Hop Relay History →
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
