import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getPendingSyncCount, markRequestRelayedOnDevice } from '../offline/requestQueue';
import { syncPendingOfflineRequests } from '../offline/syncEngine';
import { checkBleCapability, sendPacketOverWebBluetooth } from '../offline/bleTransport';
import {
  broadcastPendingToLocalPeers,
  relayToLocalShelterGateway,
  startPeerBroadcastMesh,
} from '../offline/localRelayEngine';
import { buildRelayEnvelope } from '../offline/relayProtocol';
import { getDeviceRelayAlias } from '../offline/deviceIdentity';
import { syncService } from '../services/syncService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NetworkContext = createContext(null);

export function NetworkProvider({ children }) {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncSummary, setLastSyncSummary] = useState(null);
  const [lastSyncError, setLastSyncError] = useState('');
  const [bleCapability, setBleCapability] = useState({
    supported: false,
    available: false,
    reason: 'Checking browser Bluetooth capability...',
  });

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
          `Cloud sync complete: ${result.summary.synced} synced, ${result.summary.duplicate} deduplicated.`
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

  const relayViaBle = useCallback(
    async (requestRecord) => {
      const envelope = buildRelayEnvelope(requestRecord, 'ble_gatt');
      const result = await sendPacketOverWebBluetooth(envelope);
      if (result.delivered) {
        await markRequestRelayedOnDevice(requestRecord.requestId, {
          peerName: result.peerName,
          channel: 'ble_gatt',
        });
        await refreshPendingCount();
        toast.success(`BLE peer (${result.peerName}) confirmed receipt.`);
      } else {
        toast.warning(result.reason || 'BLE peer transfer did not complete.');
      }
      return result;
    },
    [refreshPendingCount, toast]
  );

  const relayViaLocalBroadcast = useCallback(async (requestRecord) => {
    return broadcastPendingToLocalPeers(requestRecord);
  }, []);

  const relayViaShelterGateway = useCallback(
    async (requestRecord, gatewayUrl) => {
      const result = await relayToLocalShelterGateway(requestRecord, gatewayUrl);
      if (result.delivered) {
        await markRequestRelayedOnDevice(requestRecord.requestId, {
          peerName: gatewayUrl || 'Shelter Gateway',
          channel: 'shelter_gateway',
        });
        await refreshPendingCount();
        toast.success('Shelter gateway confirmed relay receipt.');
      } else {
        toast.warning(result.reason);
      }
      return result;
    },
    [refreshPendingCount, toast]
  );

  useEffect(() => {
    refreshPendingCount();
    checkBleCapability().then(setBleCapability);
  }, [refreshPendingCount]);

  useEffect(() => {
    const stopMesh = startPeerBroadcastMesh({
      onPacketReceived: ({ status }) => {
        if (status === 'imported') {
          refreshPendingCount();
          toast.info('Received store-and-forward SOS packet from local peer tab.');
        }
      },
      onPacketRelayed: () => {
        refreshPendingCount();
      },
    });
    return () => stopMesh();
  }, [refreshPendingCount, toast]);

  useEffect(() => {
    if (!isOnline || !user) return;
    getDeviceRelayAlias().then((alias) => {
      syncService
        .registerDevice({
          deviceId: alias,
          deviceAlias: alias,
          platform: 'web',
          transports: [
            'indexeddb',
            ...(bleCapability.supported ? ['web_bluetooth'] : []),
            ...(typeof BroadcastChannel !== 'undefined' ? ['broadcast'] : []),
          ],
        })
        .catch(() => {});
    });
  }, [isOnline, user, bleCapability.supported]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      autoSyncedSignatureRef.current = '';
      refreshPendingCount();
      toast.info('Connection restored — synchronizing queued requests.');
    };
    const onOffline = () => {
      setIsOnline(false);
      autoSyncedSignatureRef.current = '';
      toast.warning('Connection offline. Incidents save locally in IndexedDB for automatic relay or sync.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshPendingCount, toast]);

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
        bleCapability,
        refreshPendingCount,
        triggerSync,
        relayViaBle,
        relayViaLocalBroadcast,
        relayViaShelterGateway,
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
