import React, { useEffect, useState } from 'react';
import { Bell, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { requestService } from '../../services/requestService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CardListSkeleton, KpiCard } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function SyncMonitor() {
  const toast = useToast();
  const [monitor, setMonitor] = useState(null);
  const [notifAudit, setNotifAudit] = useState([]);

  const load = () => {
    Promise.allSettled([
      syncService.getSyncMonitor(),
      syncService.listNotificationsAudit(),
    ]).then(([mRes, nRes]) => {
      if (mRes.status === 'fulfilled') setMonitor(mRes.value);
      if (nRes.status === 'fulfilled') setNotifAudit(nRes.value?.items || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleSweep = async () => {
    try {
      const res = await requestService.runEscalationSweep();
      toast.info(`Escalation sweep checked deadlines: ${res?.escalatedCount || 0} escalated.`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to run escalation sweep.');
    }
  };

  if (!monitor) return <CardListSkeleton count={3} />;

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="floodRoadway"
        badge="No-Lost-Request Monitor"
        title="Track Offline Relay Batches, Responder ACKs & Overdue Escalations"
        purpose="Audit every SOS packet arriving from disconnected zones, inspect whether assigned units acknowledged receipt, and sweep missed deadlines to alert backup teams."
        tamilSummary="இது எதற்கு: ஆஃப்லைன் கோரிக்கைகள் ஒத்திசைவு, குழுக்களின் ஒப்புதல் மற்றும் மேல்நிலை மாற்றங்களைக் கண்காணிக்க."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">
            Offline Sync, Notification ACK &amp; Escalation Monitor
          </h1>
          <p className="text-sm text-sb-muted">
            Tracks store-and-forward D2D relay batches, notification acknowledgements, and overdue responder escalations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSweep}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sb-amber px-4 py-2 text-xs font-bold text-sb-navy hover:bg-amber-400"
          >
            <ShieldAlert className="h-4 w-4" /> Run Escalation Sweep
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-sb-navy"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Total Offline-Origin Requests"
          value={monitor.stats?.totalOfflineOrigin ?? 0}
          accentClass="text-sb-amber"
        />
        <KpiCard
          label="Synced to Server"
          value={monitor.stats?.synced ?? 0}
          accentClass="text-sb-success"
        />
        <KpiCard
          label="Dispatched Notifications"
          value={notifAudit.length}
          accentClass="text-sb-blue"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-3 text-base font-bold text-sb-navy">Offline / D2D Sync Ledger</h2>
        {monitor.items?.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-sb-muted">
            <WifiOff className="h-4 w-4" /> No offline-originated requests synced yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-sb-muted">
                  <th className="py-2 pr-3">UUID</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">Relayed By</th>
                  <th className="py-2 pr-3">Delivery / Sync</th>
                  <th className="py-2">Synced At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monitor.items.map((item) => (
                  <tr key={item.requestId}>
                    <td className="py-2.5 pr-3 font-mono">{item.requestId.slice(0, 8)}...</td>
                    <td className="py-2.5 pr-3 capitalize font-semibold">{item.category}</td>
                    <td className="py-2.5 pr-3">{item.approximateLocation}</td>
                    <td className="py-2.5 pr-3">{item.syncedBy?.name || item.createdBy?.name || 'User'}</td>
                    <td className="py-2.5 pr-3 space-x-1">
                      <StatusBadge value={item.syncStatus} />
                      {item.deliveryState && (
                        <StatusBadge value={item.deliveryState} namespace="deliveryStates" />
                      )}
                    </td>
                    <td className="py-2.5 text-sb-muted">
                      {item.syncedAt ? new Date(item.syncedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Responder Notification & Acknowledgement Audit */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-sb-navy">
          <Bell className="h-4 w-4 text-sb-blue" /> Responder Notification &amp; Acknowledgement Audit
        </h2>
        {notifAudit.length === 0 ? (
          <p className="text-sm text-sb-muted">No notification audit entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-sb-muted">
                  <th className="py-2 pr-3">Incident</th>
                  <th className="py-2 pr-3">Recipient Role</th>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Delivery State</th>
                  <th className="py-2 pr-3">Acknowledged At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifAudit.slice(0, 20).map((n) => (
                  <tr key={n.notificationId}>
                    <td className="py-2 pr-3 font-mono">{String(n.incidentId).slice(0, 8)}...</td>
                    <td className="py-2 pr-3 uppercase font-bold text-sb-navy">{n.recipientRole}</td>
                    <td className="py-2 pr-3">{n.title}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge value={n.deliveryState || 'SYNCED_TO_SERVER'} namespace="deliveryStates" />
                    </td>
                    <td className="py-2 pr-3 text-sb-muted">
                      {n.acknowledgedAt ? new Date(n.acknowledgedAt).toLocaleString() : 'Pending ACK'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
