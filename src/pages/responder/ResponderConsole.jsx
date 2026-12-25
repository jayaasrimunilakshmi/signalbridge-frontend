import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Compass,
  GitBranch,
  MapPin,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  Siren,
  Waves,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { useToast } from '../../contexts/ToastContext';
import { requestService } from '../../services/requestService';
import { volunteerService } from '../../services/volunteerService';
import { syncService } from '../../services/syncService';
import { authService } from '../../services/authService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard } from '../../components/common/DashboardPrimitives';
import policeImg from '../../assets/images/photos/police-disaster-unit.webp';
import ambulanceImg from '../../assets/images/photos/ambulance-staging.webp';
import rescueImg from '../../assets/images/photos/water-rescue-boat.webp';

const ROLE_CONFIG = {
  police: {
    titleKey: 'responder.policeTitle',
    badge: 'Police & Public Safety Dispatch',
    subtitle: 'Coordinate public-order emergencies, road closures, missing persons, and security escorts.',
    tamilPurpose: 'இது எதற்கு: பாதுகாப்பு, சாலைத் தடை மற்றும் அவசர காவல் உதவிகளை உடனே ஏற்றுச் செயல்பட.',
    icon: Shield,
    accentBg: 'bg-[#071630]',
    photo: policeImg,
    photoAlt: 'Police emergency response cruiser positioned at a regional disaster operations center',
  },
  ambulance: {
    titleKey: 'responder.ambulanceTitle',
    badge: 'Ambulance & EMS Medical Command',
    subtitle: 'Prioritize life-threatening trauma, triage incoming medical alerts, and confirm hospital handoff.',
    tamilPurpose: 'இது எதற்கு: அவசர மருத்துவம், காயமடைந்தோர் மீட்பு மற்றும் மருத்துவமனைப் பரிமாற்றத்தை உடனே ஒருங்கிணைக்க.',
    icon: Siren,
    accentBg: 'bg-[#081A33]',
    photo: ambulanceImg,
    photoAlt: 'Emergency ambulances staged together in readiness for rapid disaster evacuation and medical transport',
  },
  rescue: {
    titleKey: 'responder.rescueTitle',
    badge: 'Disaster & Flood Rescue Operations',
    subtitle: 'Deploy swift-water rescue teams, boat evacuations, and hazard stabilization without losing incidents.',
    tamilPurpose: 'இது எதற்கு: வெள்ளத்தில் சிக்கியவர்களைப் படகு மற்றும் சிறப்பு மீட்புக் குழு மூலம் பாதுகாப்பாக மீட்க.',
    icon: Waves,
    accentBg: 'bg-[#06182F]',
    photo: rescueImg,
    photoAlt: 'Water rescue team in life jackets navigating a flooded street in an inflatable rescue boat',
  },
};

export default function ResponderConsole({ roleType }) {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const {
    connected,
    notifications,
    unreadCount,
    browserPerm,
    acknowledgeNotification,
    enableBrowserNotifications,
    refreshNotifications,
  } = useSocket();

  const effectiveRole = roleType || user?.role || 'rescue';
  const config = ROLE_CONFIG[effectiveRole] || ROLE_CONFIG.rescue;
  const RoleIcon = config.icon;

  const [availableRequests, setAvailableRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState('');
  const [geoNote, setGeoNote] = useState('');

  const isVerified =
    user?.responderVerificationStatus === 'verified' || user?.volunteerStatus === 'verified';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [availRes, assignRes, alertRes] = await Promise.allSettled([
        volunteerService.listAvailableRequests({ limit: 30 }),
        syncService.listAssignments(),
        syncService.getAlerts(),
      ]);
      if (availRes.status === 'fulfilled') setAvailableRequests(availRes.value?.items || []);
      if (assignRes.status === 'fulfilled') setAssignments(assignRes.value?.items || []);
      if (alertRes.status === 'fulfilled') setAlerts(alertRes.value?.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    refreshNotifications();
  }, [loadData, refreshNotifications]);

  const handleAvailabilityChange = async (volunteerAvailability) => {
    try {
      await authService.updateProfile({ volunteerAvailability });
      await refreshUser();
      toast.success(`Responder duty status set to ${volunteerAvailability.toUpperCase()}.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update duty status.');
    }
  };

  const handleShareLocationHeartbeat = () => {
    if (!navigator.geolocation) {
      setGeoNote('Geolocation API unavailable on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          await syncService.responderHeartbeat({
            connectivityStatus: 'online',
            lastKnownCoordinates: coords,
          });
          setGeoNote(`Heartbeat synced (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
          toast.success('Live responder check-in & GPS updated.');
        } catch (err) {
          toast.error(err?.response?.data?.message || 'Heartbeat check-in failed.');
        }
      },
      () => setGeoNote('GPS permission denied — location not shared.')
    );
  };

  const handleAcceptIncident = async (requestId) => {
    setActionBusy(`accept-${requestId}`);
    try {
      await requestService.acceptIncident(
        requestId,
        `Primary acceptance by ${effectiveRole} unit (${user?.name})`
      );
      toast.success('Incident atomically locked & assigned to your unit.');
      await loadData();
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          'Incident was already claimed by another unit or cannot be accepted.'
      );
      await loadData();
    } finally {
      setActionBusy('');
    }
  };

  const handleAssignmentProgress = async (assignmentId, assignmentStatus) => {
    setActionBusy(`assign-${assignmentId}`);
    try {
      await syncService.updateAssignmentStatus(assignmentId, {
        assignmentStatus,
        notes: `Updated to ${assignmentStatus} from ${effectiveRole} console`,
      });
      toast.info(`Assignment marked ${assignmentStatus.replace(/_/g, ' ')}.`);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update assignment status.');
    } finally {
      setActionBusy('');
    }
  };

  const handleEscalateBackup = async (requestId) => {
    setActionBusy(`esc-${requestId}`);
    try {
      await requestService.escalateIncident(requestId, {
        reason: `${effectiveRole} responder requested additional backup dispatch`,
      });
      toast.warning('Backup escalation broadcast to eligible responders & Coordinator.');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to escalate incident.');
    } finally {
      setActionBusy('');
    }
  };

  const handleConfirmResolution = async (requestId) => {
    setActionBusy(`res-${requestId}`);
    try {
      await requestService.confirmResolved(
        requestId,
        `Verified completed by ${effectiveRole} responder`
      );
      toast.success('Emergency resolution verified & recorded.');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to confirm completion.');
    } finally {
      setActionBusy('');
    }
  };

  const activeAssignments = assignments.filter((a) =>
    ['assigned', 'acknowledged', 'accepted', 'in_progress', 'unconfirmed'].includes(a.assignmentStatus)
  );
  const completedCount = assignments.filter((a) => a.assignmentStatus === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Operational Header Banner with Authentic Emergency Photo */}
      <div className={`overflow-hidden rounded-2xl ${config.accentBg} text-white shadow-card`}>
        <div className="grid items-center gap-6 p-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sb-sky">
                <RoleIcon className="h-3.5 w-3.5" /> {config.badge}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                {connected ? 'Socket.IO Live Connected' : 'Polling / Reconnecting'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{t(config.titleKey)}</h1>
            <p className="text-sm text-slate-300">{config.subtitle}</p>
            <p className="text-xs font-medium text-sky-200">{config.tamilPurpose}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-300">
              {user?.department && (
                <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1">
                  Unit: <strong className="text-white">{user.department}</strong>
                </span>
              )}
              {user?.badgeReference && (
                <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1">
                  Registry: <strong className="font-mono text-white">{user.badgeReference}</strong>
                </span>
              )}
              <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1">
                Status:{' '}
                <strong className={isVerified ? 'text-emerald-300' : 'text-amber-300'}>
                  {isVerified ? 'COORDINATOR VERIFIED' : 'PENDING VERIFICATION'}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {['available', 'busy', 'offline'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleAvailabilityChange(st)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                    user?.volunteerAvailability === st
                      ? 'bg-sb-blue text-white'
                      : 'border border-white/20 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  Duty: {st}
                </button>
              ))}
              <button
                type="button"
                onClick={handleShareLocationHeartbeat}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
              >
                <Compass className="h-3.5 w-3.5" /> GPS Check-In
              </button>
              {browserPerm !== 'granted' && (
                <button
                  type="button"
                  onClick={enableBrowserNotifications}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200"
                >
                  <Bell className="h-3.5 w-3.5" /> Enable Browser Alerts
                </button>
              )}
            </div>
            {geoNote && <p className="text-xs text-sky-300">{geoNote}</p>}
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
              <img
                src={config.photo}
                alt={config.photoAlt}
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      {!isVerified && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
          <div>
            <strong>Pending Coordinator Verification:</strong> Official responder dispatch locks
            require coordinator verification before claiming incidents.
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Unacknowledged Alerts" value={unreadCount} accentClass="text-sb-red" />
        <KpiCard
          label="Open Eligible Incidents"
          value={availableRequests.length}
          accentClass="text-sb-amber"
        />
        <KpiCard
          label="Active Unit Assignments"
          value={activeAssignments.length}
          accentClass="text-sb-blue"
        />
        <KpiCard
          label="Verified Completions"
          value={completedCount}
          accentClass="text-sb-success"
        />
      </div>

      {/* Persistent Responder Notifications Inbox with Explicit Acknowledge Receipt */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <Bell className="h-4 w-4 text-sb-blue" /> Live Dispatch Notifications & ACKs
            </h2>
            <p className="text-xs text-sb-muted">
              Delivery is only marked acknowledged after you confirm receipt below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              loadData();
              refreshNotifications();
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-sb-navy hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {notifications.length === 0 ? (
            <p className="text-sm text-sb-muted">No dispatch notifications received yet.</p>
          ) : (
            notifications.slice(0, 6).map((n) => (
              <div
                key={n.notificationId}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                  n.acknowledgedAt
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-rose-200 bg-rose-50/70'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sb-navy">{n.title}</span>
                    <StatusBadge value={n.priority || 'medium'} namespace="urgency" />
                    <StatusBadge value={n.deliveryState || 'SYNCED_TO_SERVER'} namespace="deliveryStates" />
                  </div>
                  <p className="mt-1 text-sb-text">{n.body}</p>
                  <p className="mt-0.5 text-[11px] text-sb-muted">
                    Incident: <code className="font-mono">{n.incidentId?.slice(0, 8)}...</code> •{' '}
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>

                {n.acknowledgedAt ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledged
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => acknowledgeNotification(n.notificationId)}
                    className="rounded-lg bg-sb-navy px-3 py-1.5 font-bold text-white hover:bg-sb-midnight"
                  >
                    Acknowledge Receipt
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Two-Column Operational Dispatch: My Active Assignments vs Eligible Incoming Incidents */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: My Unit's Active Assignments */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
            <ClipboardList className="h-4 w-4 text-sb-blue" /> Unit Active Operations ({activeAssignments.length})
          </h2>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ) : activeAssignments.length === 0 ? (
              <p className="text-sm text-sb-muted">No active assignments locked to your unit yet.</p>
            ) : (
              activeAssignments.map((task) => {
                const req = task.requestRef || {};
                const reqId = req.requestId || task.requestId;
                return (
                  <div key={task.assignmentId} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-sb-navy px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                          {req.category || 'sos'}
                        </span>
                        <StatusBadge value={task.assignmentStatus} />
                        {req.incidentState && (
                          <StatusBadge value={req.incidentState} namespace="incidentStates" />
                        )}
                      </div>
                      <StatusBadge value={req.verifiedUrgency || req.priority || 'medium'} namespace="urgency" />
                    </div>
                    <p className="text-sm font-medium text-sb-text">{req.description}</p>
                    <p className="flex items-center gap-1 text-xs text-sb-muted">
                      <MapPin className="h-3.5 w-3.5 text-sb-blue" /> {req.approximateLocation}
                    </p>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5">
                      {['assigned', 'accepted', 'acknowledged'].includes(task.assignmentStatus) && (
                        <button
                          type="button"
                          disabled={actionBusy !== ''}
                          onClick={() => handleAssignmentProgress(task.assignmentId, 'in_progress')}
                          className="rounded-lg bg-sb-blue px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Start Assistance
                        </button>
                      )}
                      {reqId && (
                        <>
                          <button
                            type="button"
                            disabled={actionBusy !== ''}
                            onClick={() => handleConfirmResolution(reqId)}
                            className="rounded-lg bg-sb-success px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Confirm Resolved
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy !== ''}
                            onClick={() => handleEscalateBackup(reqId)}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950"
                          >
                            Request Backup
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={actionBusy !== ''}
                        onClick={() =>
                          handleAssignmentProgress(task.assignmentId, 'unable_to_continue')
                        }
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
                      >
                        Unable to Continue (Escalate)
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Incoming Eligible Incidents */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <ShieldAlert className="h-4 w-4 text-sb-red" /> Incoming Eligible Incidents ({availableRequests.length})
            </h2>
            <p className="mt-0.5 text-xs text-sb-muted">
              Atomic acceptance prevents conflicting dispatch across units.
            </p>
            <div className="mt-4 space-y-3">
              {!isVerified ? (
                <p className="text-sm text-amber-900">Awaiting coordinator verification.</p>
              ) : availableRequests.length === 0 ? (
                <p className="text-sm text-sb-muted">No unclaimed incidents in your category queue.</p>
              ) : (
                availableRequests.map((req) => (
                  <div key={req.requestId} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-sb-navy px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                          {req.category}
                        </span>
                        <StatusBadge
                          value={req.incidentState || 'PENDING'}
                          namespace="incidentStates"
                        />
                        <StatusBadge
                          value={req.verifiedUrgency || req.priority || 'medium'}
                          namespace="urgency"
                        />
                      </div>
                      <span className="font-mono text-[11px] text-sb-muted">
                        {req.requestId.slice(0, 8)}...
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-sb-text">{req.description}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-sb-muted">
                      <MapPin className="h-3.5 w-3.5 text-sb-blue" /> {req.approximateLocation}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy !== ''}
                        onClick={() => handleAcceptIncident(req.requestId)}
                        className="rounded-lg bg-sb-blue px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-60"
                      >
                        {actionBusy === `accept-${req.requestId}` ? 'Claiming...' : 'Accept Incident'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy !== ''}
                        onClick={() => handleEscalateBackup(req.requestId)}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
                      >
                        Escalate Priority
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-sb-navy p-5 text-white shadow-card">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Radio className="h-4 w-4 text-sb-sky" /> Offline D2D Relay & Active Alerts ({alerts.length})
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              Sync offline store-and-forward citizen relays collected in dead zones via Web Bluetooth, BroadcastChannel, or Shelter Gateways.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to="/citizen/relay-network"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-3.5 py-2 text-xs font-bold text-white"
              >
                <GitBranch className="h-3.5 w-3.5" /> Open D2D Relay Hub
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
