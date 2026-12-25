import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useSocket } from '../../contexts/SocketContext';

export function OfflineBanner({ className = '' }) {
  const { user } = useAuth();
  const { isOnline, pendingCount, syncing, triggerSync } = useNetwork();
  const {
    notifications,
    unreadCount,
    browserPerm,
    enableBrowserNotifications,
    sendTestNotification,
    acknowledgeNotification,
  } = useSocket();

  if (isOnline && pendingCount === 0) {
    return null;
  }

  if (!isOnline) {
    const latestOfflineAlert = notifications[0];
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
              Offline Mode Active — New SOS requests save locally for store-and-forward D2D relay &amp; auto-sync.
              {pendingCount > 0 ? ` (${pendingCount} queued)` : ''}
              {unreadCount > 0 ? ` • ${unreadCount} unread alert(s)` : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {browserPerm === 'granted' ? (
              <button
                type="button"
                onClick={sendTestNotification}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <Bell className="h-3 w-3 text-sb-success" /> Test Offline Alert
              </button>
            ) : browserPerm !== 'unsupported' ? (
              <button
                type="button"
                onClick={enableBrowserNotifications}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100"
              >
                <Bell className="h-3 w-3 text-sb-amber" />{' '}
                {browserPerm === 'denied' ? 'Browser Alerts Blocked' : 'Enable Offline Alerts'}
              </button>
            ) : null}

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
        {latestOfflineAlert && (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/80 pt-1 text-[11px] text-amber-900">
            <span className="truncate">
              <strong>Latest Notification:</strong> {latestOfflineAlert.title} — {latestOfflineAlert.body}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {!latestOfflineAlert.acknowledgedAt && (
                <button
                  type="button"
                  onClick={() => acknowledgeNotification(latestOfflineAlert.notificationId)}
                  className="rounded bg-sb-navy px-2 py-0.5 text-[10px] font-bold text-white"
                >
                  Mark Seen
                </button>
              )}
              <Link to="/citizen/offline" className="font-bold underline">
                Open Inbox
              </Link>
            </div>
          </div>
        )}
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
