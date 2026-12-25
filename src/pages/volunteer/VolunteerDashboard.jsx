import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardList,
  History,
  Package,
  RefreshCw,
  ScanLine,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { volunteerService } from '../../services/volunteerService';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function VolunteerDashboard() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingAvail, setSavingAvail] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await volunteerService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load volunteer dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAvailabilityChange = async (nextAvail) => {
    setSavingAvail(true);
    try {
      const updatedUser = await volunteerService.updateAvailability({
        volunteerAvailability: nextAvail,
      });
      if (updatedUser) setUser(updatedUser);
    } finally {
      setSavingAvail(false);
    }
  };

  const totals = dashboard?.totals || {
    totalAssignedTasks: 0,
    pendingTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    availableVerifiedRequests: 0,
    resourceContributions: 0,
    approvedResourceContributions: 0,
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
              Volunteer Portal • {user?.name}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">{t('volunteer.dashboardTitle')}</h1>
            <p className="mt-1 text-sm text-slate-300">
              Verification Status:{' '}
              <span
                className={`font-bold uppercase ${
                  user?.volunteerStatus === 'verified' ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {user?.volunteerStatus}
              </span>{' '}
              • Service Area: {user?.serviceArea || 'Unspecified'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-300">{t('volunteer.availability')}:</span>
            {['available', 'busy', 'offline'].map((status) => (
              <button
                key={status}
                type="button"
                disabled={savingAvail}
                onClick={() => handleAvailabilityChange(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                  user?.volunteerAvailability === status
                    ? 'bg-sb-success text-white'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {status}
              </button>
            ))}
            <button
              type="button"
              onClick={load}
              className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              aria-label="Refresh volunteer dashboard"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {user?.volunteerStatus !== 'verified' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
          <div>{t('volunteer.pendingVerificationBanner')}</div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Real DB KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Total Assigned</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-navy">
            {loading ? '—' : totals.totalAssignedTasks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Pending Accept</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-amber">
            {loading ? '—' : totals.pendingTasks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Active Tasks</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-blue">
            {loading ? '—' : totals.activeTasks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Completed Tasks</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-success">
            {loading ? '—' : totals.completedTasks}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Resources Contributed</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sb-navy">
            {loading ? '—' : totals.resourceContributions}
          </p>
          <p className="text-[11px] text-sb-muted">
            {totals.approvedResourceContributions} approved
          </p>
        </div>
      </div>

      {/* Recent Assignments, Resource Contribution, History, Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <ClipboardList className="h-5 w-5 text-sb-blue" /> Recent Assignments
            </h2>
            <Link to="/volunteer/assigned" className="text-xs font-semibold text-sb-blue hover:underline">
              Manage All →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ) : !dashboard?.recentAssignments?.length ? (
              <p className="text-sm text-sb-muted">No assignments yet.</p>
            ) : (
              dashboard.recentAssignments.map((task) => (
                <div key={task.assignmentId} className="rounded-xl border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-sb-navy">
                      {task.requestRef?.category || 'request'}
                    </span>
                    <StatusBadge value={task.assignmentStatus} />
                  </div>
                  <p className="mt-1 text-sm text-sb-text">{task.requestRef?.description}</p>
                  <p className="mt-1 text-xs text-sb-muted">{task.requestRef?.approximateLocation}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <Package className="h-4 w-4 text-sb-success" /> My Resources
              </h2>
              <Link to="/volunteer/resources" className="text-xs font-semibold text-sb-blue hover:underline">
                Manage →
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {!dashboard?.myResources?.length ? (
                <p className="text-xs text-sb-muted">No resources submitted yet.</p>
              ) : (
                dashboard.myResources.map((r) => (
                  <div key={r.resourceId} className="rounded-lg bg-sb-bg p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sb-navy">{r.title}</span>
                      <StatusBadge value={r.verificationStatus} />
                    </div>
                    <p className="mt-0.5 text-sb-muted">
                      {r.quantity} {r.unit}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <History className="h-4 w-4 text-sb-blue" /> Task History
              </h2>
              <Link to="/volunteer/history" className="text-xs font-semibold text-sb-blue hover:underline">
                All →
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {!dashboard?.taskHistory?.length ? (
                <p className="text-xs text-sb-muted">No completed tasks yet.</p>
              ) : (
                dashboard.taskHistory.map((h) => (
                  <div key={h.assignmentId} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                    <span className="truncate font-medium">{h.requestRef?.approximateLocation || 'Task'}</span>
                    <StatusBadge value={h.assignmentStatus} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
                <BellRing className="h-4 w-4 text-sb-red" /> Zone Alerts
              </h2>
              <Link to="/citizen/emergency-alerts" className="text-xs font-semibold text-sb-blue hover:underline">
                View →
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {!dashboard?.activeAlerts?.length ? (
                <p className="text-xs text-sb-muted">No active emergency alerts.</p>
              ) : (
                dashboard.activeAlerts.map((a) => (
                  <div key={a.alertId} className="rounded-lg bg-amber-50 p-2.5 text-xs border border-amber-200">
                    <p className="font-bold text-amber-950">{a.title}</p>
                    <p className="text-amber-900">{a.zone}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-sb-navy p-5 text-white shadow-card">
            <h3 className="text-sm font-bold">Offline QR Field Relay</h3>
            <p className="mt-1 text-xs text-slate-300">
              Scan citizen QR codes in dead zones and sync when back online.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/citizen/qr-scan"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sb-blue py-2 text-xs font-bold text-white"
              >
                <ScanLine className="h-4 w-4" /> Scan QR Code
              </Link>
              <Link
                to="/volunteer/available-tasks"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" /> Available Tasks ({totals.availableVerifiedRequests})
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
