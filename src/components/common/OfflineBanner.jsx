import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';

export function OfflineBanner({ className = '' }) {
  const { user } = useAuth();
  const { isOnline, pendingCount, syncing, triggerSync } = useNetwork();

  if (isOnline && pendingCount === 0) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        role="region"
        aria-label="Offline mode banner"
        className={`border-b border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 ${className}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <WifiOff className="h-4 w-4 shrink-0 text-sb-amber" />
            <span>
              Offline Mode Active — New SOS requests save locally in IndexedDB and stay ready for store-and-forward D2D relay or auto-sync when connectivity returns.
              {pendingCount > 0 ? ` (${pendingCount} saved locally)` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/citizen/create"
              className="rounded-lg bg-sb-navy px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sb-midnight"
            >
              Create Offline SOS
            </Link>
            <Link
              to="/citizen/offline"
              className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100"
            >
              Offline Queue ({pendingCount})
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Pending synchronization banner"
      className={`border-b border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sb-navy ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <Wifi className="h-4 w-4 shrink-0 text-sb-blue" />
          <span>
            Connection restored — {pendingCount} offline request(s) pending cloud synchronization.
          </span>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <button
              type="button"
              onClick={triggerSync}
              disabled={syncing}
              className="inline-flex items-center gap-1 rounded-lg bg-sb-blue px-3 py-1 text-[11px] font-bold text-white hover:bg-blue-600 disabled:opacity-60"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Now'}
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-sb-navy px-3 py-1 text-[11px] font-bold text-white hover:bg-sb-midnight"
            >
              Sign In to Sync
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
