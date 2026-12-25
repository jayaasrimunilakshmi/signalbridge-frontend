import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BrainCircuit,
  Cloud,
  Package,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useLanguage } from '../../contexts/LanguageContext';
import { RequestMap } from '../../components/maps/RequestMap';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getOverview();
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load command center overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  }

  const totals = data?.totals || {};
  const aws = data?.awsStatus || {};
  const series = data?.emergencyActivitySeries || [];
  const maxDayCount = Math.max(1, ...series.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
            Admin / Coordinator Command Center
          </span>
          <h1 className="mt-1 text-2xl font-extrabold">{t('admin.dashboardTitle')}</h1>
          <p className="mt-1 text-sm text-slate-300">
            Real-time emergency operations, volunteer performance, AI advisories, and AWS sync telemetry.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
        >
          <RefreshCw className="h-4 w-4" /> Refresh Metrics
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* 6 Primary Real KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Total Requests</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-navy">{totals.totalRequests ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Critical Requests</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-red">{totals.criticalRequests ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Pending Requests</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-amber">{totals.pendingRequests ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Active Volunteers</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-blue">{totals.activeVolunteers ?? 0}</p>
          <p className="text-[11px] text-sb-muted">{totals.verifiedVolunteers ?? 0} verified</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Available Resources</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-navy">{totals.availableResources ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold uppercase text-sb-muted">Completed Ops</p>
          <p className="mt-1.5 text-2xl font-extrabold text-sb-success">{totals.completedRequests ?? 0}</p>
        </div>
      </div>

      {/* Emergency Activity Chart & QR Sync / AWS Monitoring */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <Activity className="h-4 w-4 text-sb-blue" /> Emergency Activity Chart (Last 7 Days)
            </h2>
            <Link to="/admin/analytics" className="text-xs font-semibold text-sb-blue hover:underline">
              Full Analytics →
            </Link>
          </div>
          <div className="mt-6 flex h-40 items-end gap-3">
            {series.map((day) => {
              const pct = Math.max(8, Math.round((day.count / maxDayCount) * 100));
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-xs font-bold text-sb-navy">{day.count}</span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-slate-100 p-1">
                    <div
                      className="w-full rounded-md bg-sb-blue transition-all"
                      style={{ height: `${day.count === 0 ? 4 : pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-sb-muted">{day.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 grid gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <WifiOff className="h-4 w-4 text-sb-amber" /> QR Synchronization Monitoring
              </h2>
              <Link to="/admin/sync" className="text-xs font-semibold text-sb-blue hover:underline">
                Monitor →
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-sb-bg p-3">
                <p className="text-xl font-extrabold text-sb-amber">{totals.offlineRequests ?? 0}</p>
                <p className="text-[11px] text-sb-muted">Offline-Origin</p>
              </div>
              <div className="rounded-xl bg-sb-bg p-3">
                <p className="text-xl font-extrabold text-sb-success">
                  {totals.offlineSyncedRequests ?? 0}
                </p>
                <p className="text-[11px] text-sb-muted">Cloud Synced</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <Cloud className="h-4 w-4 text-sb-blue" /> AWS Integration & Approvals
              </h2>
              <div className="flex gap-2 text-xs">
                <Link to="/admin/volunteers" className="font-semibold text-sb-blue hover:underline">
                  Vols ({totals.pendingVolunteers ?? 0})
                </Link>
                <Link to="/admin/resources" className="font-semibold text-sb-blue hover:underline">
                  Res ({totals.pendingResources ?? 0})
                </Link>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <span>
                S3:{' '}
                <strong className={aws.s3Configured ? 'text-sb-success' : 'text-sb-amber'}>
                  {aws.s3Configured ? 'AWS Connected' : 'Local Fallback'}
                </strong>
              </span>
              <span>
                SES:{' '}
                <strong className={aws.sesConfigured ? 'text-sb-success' : 'text-sb-amber'}>
                  {aws.sesConfigured ? 'AWS Connected' : 'Local Outbox'}
                </strong>
              </span>
              <span>
                Bedrock:{' '}
                <strong className={aws.bedrockConfigured ? 'text-sb-success' : 'text-sb-amber'}>
                  {aws.bedrockConfigured ? 'Configured' : 'Rule Fallback'}
                </strong>
              </span>
              <span>
                SNS:{' '}
                <strong className={aws.snsConfigured ? 'text-sb-success' : 'text-sb-amber'}>
                  {aws.snsConfigured ? 'Configured' : 'Local Only'}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Emergency Map */}
      <RequestMap requests={data?.mapRequests || []} />

      {/* Recent Requests, AI Recommendations, Resource Availability, Volunteer Performance */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-sb-navy">Recent Emergency Requests</h2>
            <Link to="/admin/requests" className="text-xs font-semibold text-sb-blue hover:underline">
              Manage All →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data?.recentRequests?.length ? (
              <p className="text-sm text-sb-muted">No emergency requests recorded yet.</p>
            ) : (
              data.recentRequests.slice(0, 5).map((req) => (
                <div key={req.requestId} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase text-sb-navy">{req.category}</span>
                    <div className="flex gap-1.5">
                      <StatusBadge value={req.status} />
                      <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sb-text">{req.description}</p>
                  <p className="mt-0.5 text-sb-muted">{req.approximateLocation}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          {/* AI Recommendations */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <BrainCircuit className="h-4 w-4 text-sb-blue" /> AI Priority Recommendations
              </h2>
              <Link
                to="/admin/ai-intelligence"
                className="text-xs font-semibold text-sb-blue hover:underline"
              >
                Open AI Console →
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {!data?.aiRecommendations?.length ? (
                <p className="text-xs text-sb-muted">No high/critical AI advisories flagged.</p>
              ) : (
                data.aiRecommendations.map((ai) => (
                  <div key={ai.requestId} className="rounded-lg bg-indigo-50 p-2.5 text-xs">
                    <div className="flex items-center justify-between font-bold text-indigo-950">
                      <span className="uppercase">{ai.category}</span>
                      <StatusBadge value={ai.suggestedLevel} namespace="urgency" />
                    </div>
                    <p className="mt-1 text-indigo-900">{ai.summary}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Resource Availability & Volunteer Performance */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-sb-navy">
                  <Package className="h-4 w-4 text-sb-success" /> Resource Availability
                </h3>
                <Link
                  to="/admin/resource-intelligence"
                  className="text-[11px] font-semibold text-sb-blue hover:underline"
                >
                  Details →
                </Link>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                {!data?.resourceAvailability?.length ? (
                  <p className="text-sb-muted">No approved resources yet.</p>
                ) : (
                  data.resourceAvailability.slice(0, 4).map((r) => (
                    <div key={r.resourceId} className="flex items-center justify-between">
                      <span className="truncate font-medium">{r.title}</span>
                      <span className="font-bold text-sb-blue">
                        {r.quantity} {r.unit}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-sb-navy">
                  <UserCheck className="h-4 w-4 text-sb-blue" /> Volunteer Performance
                </h3>
                <Link
                  to="/admin/smart-dispatch"
                  className="text-[11px] font-semibold text-sb-blue hover:underline"
                >
                  Dispatch →
                </Link>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                {!data?.volunteerPerformance?.length ? (
                  <p className="text-sb-muted">No volunteer assignments yet.</p>
                ) : (
                  data.volunteerPerformance.slice(0, 4).map((vp) => (
                    <div key={vp.volunteerId} className="flex items-center justify-between">
                      <span className="truncate font-medium">{vp.name}</span>
                      <span className="font-bold text-sb-success">
                        {vp.completed}/{vp.total} done
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Audit Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
            <ShieldAlert className="h-4 w-4 text-sb-blue" /> Recent Audit Activity
          </h2>
          <Link to="/admin/logs" className="text-xs font-semibold text-sb-blue hover:underline">
            View Full Logs →
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Entity</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentActivityLogs || []).slice(0, 8).map((log) => (
                <tr key={log._id}>
                  <td className="py-2 pr-3 font-semibold text-sb-navy">{log.action}</td>
                  <td className="py-2 pr-3 text-sb-muted">
                    {log.actorId?.name || log.actorRole || 'system'}
                  </td>
                  <td className="py-2 pr-3 font-mono text-sb-muted">
                    {log.entityType}:{String(log.entityId).slice(0, 10)}
                  </td>
                  <td className="py-2 text-sb-muted">{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
