import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function SyncMonitor() {
  const [monitor, setMonitor] = useState(null);

  const load = () => {
    syncService.getSyncMonitor().then(setMonitor);
  };

  useEffect(() => {
    load();
  }, []);

  if (!monitor) return <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">Offline Synchronization Monitor</h1>
          <p className="text-sm text-sb-muted">
            Tracks requests created offline and relayed via QR into the cloud.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-sb-navy"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Total Offline-Origin Requests</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-amber">
            {monitor.stats?.totalOfflineOrigin ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Successfully Synced</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-success">
            {monitor.stats?.synced ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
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
                  <th className="py-2 pr-3">Sync Status</th>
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
                    <td className="py-2.5 pr-3">
                      <StatusBadge value={item.syncStatus} />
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
    </div>
  );
}
