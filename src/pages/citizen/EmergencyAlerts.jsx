import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BellRing, Clock, MapPin, PlusCircle, ShieldAlert, WifiOff } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { useAuth } from '../../contexts/AuthContext';
import { cacheEmergencyAlerts, getCachedEmergencyAlerts } from '../../offline/requestQueue';
import { showSystemNotification } from '../../offline/offlineNotificationStore';
import { useSocket } from '../../contexts/SocketContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function EmergencyAlerts() {
  const { user } = useAuth();
  const { notifications: deviceNotifications, unreadCount, acknowledgeNotification } = useSocket();
  const toast = useToast();
  const [zoneFilter, setZoneFilter] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [history, setHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState('');
  const [usingCache, setUsingCache] = useState(false);
  const [notifStatus, setNotifStatus] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Admin publish form state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('warning');
  const [zone, setZone] = useState('');
  const [category, setCategory] = useState('flood');
  const [publishMsg, setPublishMsg] = useState('');
  const [publishError, setPublishError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await syncService.listPublicAlerts(zoneFilter.trim());
      setAlerts(data?.alerts || []);
      setShelters(data?.nearbyResourcesAndShelters || []);
      setHistory(data?.history || []);
      setLastUpdated(data?.lastUpdatedAt || new Date().toISOString());
      setUsingCache(false);
      if (!zoneFilter.trim()) {
        cacheEmergencyAlerts(data?.alerts || []).catch(() => {});
      }
    } catch {
      const cached = await getCachedEmergencyAlerts().catch(() => []);
      const filtered = zoneFilter.trim()
        ? cached.filter((a) =>
            String(a.zone || '')
              .toLowerCase()
              .includes(zoneFilter.trim().toLowerCase())
          )
        : cached;
      setAlerts(filtered);
      setUsingCache(true);
    }
  }, [zoneFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      await showSystemNotification(
        'SignalBridge Alerts Enabled',
        'Live alerts now work for both online responder updates and offline D2D / local queue events.'
      );
      toast.success('Browser alerts enabled (works online & offline).');
    } else {
      toast.warning('Browser notification permission was blocked or dismissed.');
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    setPublishMsg('');
    setPublishError('');
    try {
      await syncService.publishAlert({
        title,
        message,
        severity,
        zone,
        category,
        expiresInHours: 24,
      });
      setTitle('');
      setMessage('');
      setZone('');
      setPublishMsg('Official emergency alert published.');
      toast.success('Official emergency alert published.');
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to publish official alert.';
      setPublishError(msg);
      toast.error(msg);
    }
  };

  const handleDeactivate = async (alertId) => {
    setPublishError('');
    try {
      await syncService.deactivateAlert(alertId);
      toast.info('Alert deactivated.');
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to deactivate alert.';
      setPublishError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
              <BellRing className="h-3.5 w-3.5" /> Coordinator-Verified Geo Alerts
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">Geo-Based Emergency Alerts & Shelters</h1>
            <p className="mt-1 text-xs text-slate-300">
              Only authorized coordinators publish official alerts. Offline users see cached updates.
            </p>
          </div>

          {notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={requestNotificationPermission}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <Bell className="h-4 w-4 text-sb-amber" />
              {notifStatus === 'granted'
                ? 'Browser Alerts Active'
                : notifStatus === 'denied'
                ? 'Notifications Blocked'
                : 'Enable Browser Alerts'}
            </button>
          )}
        </div>
      </div>

      {/* Location Filter & Cache Notice */}
      <ModuleContextBanner
        photoKey="floodSandbags"
        badge="Official Alerts & Shelters"
        title="Read Evacuation Advisories & Verified Safe Shelters"
        purpose="View real-time zone flood warnings, verified shelter stock, and cached emergency alerts—available even when mobile networks go down."
        tamilSummary="இது எதற்கு: அரசு/ஒருங்கிணைப்பாளர் வெளியிடும் வெள்ள எச்சரிக்கைகள் மற்றும் பாதுகாப்பான முகாம்களின் விவரங்களை அறிய."
        highlights={['Offline Alert Snapshot Cache', 'Browser & Offline Notifications', 'Zone-Based Filtering']}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <div className="flex flex-1 items-center gap-2 min-w-[240px]">
          <MapPin className="h-4 w-4 text-sb-blue" />
          <input
            type="text"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            placeholder="Filter alerts by zone or area (e.g., Velachery, Ward 14)..."
            className="w-full text-sm focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-sb-muted">
          {usingCache && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
              <WifiOff className="h-3 w-3" /> Cached Offline Snapshot
            </span>
          )}
          {lastUpdated && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Updated {new Date(lastUpdated).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Offline & Local Device Notification Inbox (Always Available Offline) */}
      {deviceNotifications.length > 0 && (
        <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-card space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
              <Bell className="h-4 w-4 text-sb-blue" /> Local &amp; Synced Device Notifications ({unreadCount} unread)
            </h2>
          </div>
          <div className="space-y-2">
            {deviceNotifications.slice(0, 6).map((n) => (
              <div
                key={n.notificationId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-sb-navy">{n.title}</span>
                  <p className="mt-0.5 text-sb-text">{n.body}</p>
                  <p className="mt-0.5 text-[11px] text-sb-muted">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {n.acknowledgedAt ? (
                  <span className="rounded bg-emerald-100 px-2 py-1 font-bold text-emerald-800">
                    Seen
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => acknowledgeNotification(n.notificationId)}
                    className="rounded-lg bg-sb-navy px-2.5 py-1 font-bold text-white"
                  >
                    Mark Seen
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Coordinator Publish Form (Admin Only) */}
      {user?.role === 'admin' && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3"
        >
          <h2 className="flex items-center gap-2 text-sm font-bold text-sb-navy">
            <PlusCircle className="h-4 w-4 text-sb-red" /> Publish Official Coordinator Alert
          </h2>
          {publishMsg && (
            <div className="rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-900">
              {publishMsg}
            </div>
          )}
          {publishError && (
            <div className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-800">
              {publishError}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Alert Title"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              type="text"
              required
              minLength={2}
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="Target Zone / Ward"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="advisory">Advisory</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="flood">Flood</option>
              <option value="weather">Weather</option>
              <option value="medical">Medical</option>
              <option value="shelter">Shelter</option>
              <option value="general">General</option>
            </select>
            <input
              type="text"
              required
              minLength={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Official alert guidance and safe shelter directions..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-sb-red px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              Publish Alert
            </button>
          </div>
        </form>
      )}

      {/* Active Alerts & Verified Shelters */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-sb-navy">
            Active Emergency Zone Alerts ({alerts.length})
          </h2>
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-sb-muted">
              No active coordinator alerts match your selected zone right now.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.alertId}
                className={`rounded-2xl border p-5 shadow-card ${
                  alert.severity === 'critical'
                    ? 'border-rose-300 bg-rose-50'
                    : alert.severity === 'warning'
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-blue-200 bg-blue-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-sb-red" />
                    <span className="rounded-full bg-sb-navy px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                      {alert.severity}
                    </span>
                    <span className="text-xs font-bold text-sb-navy">{alert.zone}</span>
                  </div>
                  <span className="text-[11px] text-sb-muted">
                    Expires: {new Date(alert.expiresAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-extrabold text-sb-navy">{alert.title}</h3>
                <p className="mt-1 text-sm text-sb-text">{alert.message}</p>

                {user?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleDeactivate(alert.alertId)}
                    className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-sb-text"
                  >
                    Deactivate Alert
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="text-base font-bold text-sb-navy">Verified Shelters & Supplies</h2>
            <div className="mt-3 space-y-2.5">
              {shelters.length === 0 ? (
                <p className="text-xs text-sb-muted">No verified supplies loaded.</p>
              ) : (
                shelters.slice(0, 6).map((s) => (
                  <div key={s.resourceId} className="rounded-xl border border-slate-100 bg-sb-bg p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sb-navy">{s.title}</span>
                      <StatusBadge value={s.availabilityStatus} />
                    </div>
                    <p className="mt-1 text-sb-muted">
                      {s.quantity} {s.unit} • {s.approximateLocation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {history.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h2 className="text-sm font-bold text-sb-navy">Recent Alert History</h2>
              <div className="mt-2 space-y-2 text-xs">
                {history.slice(0, 5).map((h) => (
                  <div key={h.alertId} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="truncate font-medium text-sb-text">{h.title}</span>
                    <span className="text-[11px] text-sb-muted">{h.zone}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
