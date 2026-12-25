import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getPendingSyncCount } from '../offline/requestQueue';
import { syncPendingOfflineRequests } from '../offline/syncEngine';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NetworkContext = createContext(null);

export function NetworkProvider({ children }) {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncSummary, setLastSyncSummary] = useState(null);
  const [lastSyncError, setLastSyncError] = useState('');
  const { user } = useAuth();
  const toast = useToast();
  const autoSyncedSignatureRef = useRef('');

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getPendingSyncCount();
      setPendingCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || !user || syncing) return null;
    setSyncing(true);
    setLastSyncError('');
    try {
      const result = await syncPendingOfflineRequests();
      setLastSyncSummary({
        ...result.summary,
        timestamp: new Date().toISOString(),
      });
      await refreshPendingCount();
      if (result.summary.total > 0) {
        toast.success(
          `Sync complete: ${result.summary.synced} synced, ${result.summary.duplicate} duplicate(s).`
        );
      }
      return result;
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Synchronization failed.';
      setLastSyncError(msg);
      toast.error(msg);
      return null;
    } finally {
      setSyncing(false);
    }
  }, [user, syncing, refreshPendingCount, toast]);

  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      autoSyncedSignatureRef.current = '';
      refreshPendingCount();
      toast.info('Back online — connection restored.');
    };
    const onOffline = () => {
      setIsOnline(false);
      autoSyncedSignatureRef.current = '';
      toast.warning('You are offline. Requests will be saved locally in IndexedDB.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshPendingCount, toast]);

  // Auto-sync once per online+user+pendingCount state so failed items never loop infinitely
  useEffect(() => {
    if (!isOnline || !user || pendingCount === 0 || syncing) return;
    const signature = `${user.id}:${pendingCount}`;
    if (autoSyncedSignatureRef.current === signature) return;
    autoSyncedSignatureRef.current = signature;
    triggerSync();
  }, [isOnline, user, pendingCount, syncing, triggerSync]);

  return (
    <NetworkContext.Provider
      value={{
        isOnline,
        pendingCount,
        syncing,
        lastSyncSummary,
        lastSyncError,
        refreshPendingCount,
        triggerSync,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
}
