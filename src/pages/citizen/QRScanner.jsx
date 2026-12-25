import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRScannerPanel } from '../../components/qr/QRScannerPanel';
import { listOfflineRequests } from '../../offline/requestQueue';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function QRScanner() {
  const [recentImports, setRecentImports] = useState([]);

  const refresh = () => {
    listOfflineRequests()
      .then((all) => setRecentImports(all.filter((r) => r.source === 'qr_import').slice(0, 5)))
      .catch(() => {});
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">QR Relay Scanner</h1>
          <p className="text-sm text-sb-muted">
            Import offline emergency requests from another person's device and sync when online.
          </p>
        </div>
        <Link
          to="/citizen/offline"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-sb-navy"
        >
          Open Offline Queue →
        </Link>
      </div>

      <QRScannerPanel onImported={refresh} />

      {recentImports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-bold text-sb-navy">Recently Imported QR Requests</h2>
          <div className="mt-3 space-y-2.5">
            {recentImports.map((item) => (
              <div
                key={item.requestId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm"
              >
                <div>
                  <span className="font-bold uppercase text-sb-navy">{item.category}</span> —{' '}
                  <span className="text-sb-muted">{item.approximateLocation}</span>
                </div>
                <StatusBadge value={item.syncStatus} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
