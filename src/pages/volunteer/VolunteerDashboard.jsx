import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Compass,
  GitBranch,
  History,
  Package,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { volunteerService } from '../../services/volunteerService';
import { syncService } from '../../services/syncService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/DashboardPrimitives';
import { useToast } from '../../contexts/ToastContext';
import volunteersImg from '../../assets/images/photos/volunteers-supplies.webp';

export default function VolunteerDashboard() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();
  const { connected, notifications, unreadCount, acknowledgeNotification } = useSocket();
  const toast = useToast();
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
      toast.success(`Availability updated to ${nextAvail}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update availability.');
    } finally {
      setSavingAvail(false);
    }
  };

  const handleGpsHeartbeat = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is unavailable on this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await syncService.responderHeartbeat({
            connectivityStatus: 'online',
            lastKnownCoordinates: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          });
          toast.success('Volunteer GPS location & connectivity heartbeat synced.');
        } catch (err) {
          toast.error(err?.response?.data?.message || 'Heartbeat update failed.');
        }
      },
      () => toast.info('GPS permission declined — location remains private.')
    );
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

  const isVerified =
    user?.responderVerificationStatus === 'verified' || user?.volunteerStatus === 'verified';

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="grid items-center gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
                Volunteer Portal • {user?.name}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-600/40 text-slate-300'
                }`}
              >
                {connected ? 'Live Dispatch Alerts Active' : 'Polling Mode'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold">{t('volunteer.dashboardTitle')}</h1>
            <p className="text-sm text-slate-300">
              Verification Status:{' '}
              <span
                className={`font-bold uppercase ${
                  isVerified ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {user?.volunteerStatus}
              </span>{' '}
              • Service Area: {user?.serviceArea || 'Unspecified'}
              {user?.trainingCertifications?.length > 0 &&
                ` • Certifications: ${user.trainingCertifications.join(', ')}`}
            </p>
            <p className="text-xs text-sky-200/95">
              இது எதற்கு: உங்கள் பகுதிக்கு ஒதுக்கப்படும் அவசர உதவிகளைப் பெறவும், நிவாரணப் பொருட்களைப் பதிவு செய்யவும், ஆஃப்லைன் செய்திகளை ஒத்திசைக்கவும் உதவுகிறது.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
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
                onClick={handleGpsHeartbeat}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200"
              >
                <Compass className="h-3.5 w-3.5" /> GPS Check-In
              </button>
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

          <div className="lg:col-span-4 overflow-hidden rounded-xl border border-white/10">
            <img
              src={volunteersImg}
              alt="Community volunteers unloading blue emergency supply crates for flood relief distribution"
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </div>

      {!isVerified && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
          <div>{t('volunteer.pendingVerificationBanner')}</div>
        </div>
      )}

      {notifications.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <Bell className="h-4 w-4 text-sb-blue" /> Live Responder Notifications ({unreadCount} unacknowledged)
            </h2>
          </div>
          <div className="mt-2.5 space-y-2">
            {notifications.slice(0, 3).map((n) => (
              <div
                key={n.notificationId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <span>
                  <strong className="text-sb-navy">{n.title}:</strong> {n.body}
                </span>
                {n.acknowledgedAt ? (
                  <span className="font-bold text-sb-success">Acknowledged</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => acknowledgeNotification(n.notificationId)}
                    className="rounded-lg bg-sb-navy px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Acknowledge Receipt
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Real DB KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <KpiCard label="Total Assigned" value={totals.totalAssignedTasks} loading={loading} accentClass="text-sb-navy" />
        <KpiCard label="Pending Accept" value={totals.pendingTasks} loading={loading} accentClass="text-sb-amber" />
        <KpiCard label="Active Tasks" value={totals.activeTasks} loading={loading} accentClass="text-sb-blue" />
        <KpiCard label="Completed Tasks" value={totals.completedTasks} loading={loading} accentClass="text-sb-success" />
        <KpiCard
          label="Resources Contributed"
          value={totals.resourceContributions}
          loading={loading}
          accentClass="text-sb-navy"
          sublabel={`${totals.approvedResourceContributions} approved`}
        />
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
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Radio className="h-4 w-4 text-sb-sky" /> Offline D2D Relay Hub
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              Carry and synchronize offline citizen packets via Web Bluetooth, local peers, or
              Shelter Gateways. Never enter floodwaters without swift-water rescue training.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/citizen/relay-network"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sb-blue py-2 text-xs font-bold text-white"
              >
                <GitBranch className="h-4 w-4" /> Open D2D Relay Hub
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
