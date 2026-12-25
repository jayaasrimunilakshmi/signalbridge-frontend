import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getOfflineDb } from '../offline/database';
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
import { recordOfflineNotification } from '../offline/offlineNotificationStore';
import { syncService } from '../services/syncService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NetworkContext = createContext(null);

async function resolveRequestRecord(requestOrId) {
  if (requestOrId && typeof requestOrId === 'object' && requestOrId.requestId) {
    return requestOrId;
  }
  const db = await getOfflineDb();
  return db.get('requests', String(requestOrId || ''));
}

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

  const notifyOfflineSaved = useCallback(async (record) => {
    if (!record?.requestId) return null;
    return recordOfflineNotification({
      notificationId: `local-sos-${record.requestId}`,
      incidentId: record.requestId,
      title: 'Offline SOS Saved Locally',
      body: `${String(record.category || 'emergency').toUpperCase()} near ${record.approximateLocation || 'zone'} saved in IndexedDB (${record.deliveryState || 'WAITING_FOR_CONNECTION'}).`,
      priority: record.priority || 'high',
      deliveryState: record.deliveryState || 'WAITING_FOR_CONNECTION',
      url: '/citizen/offline',
    });
  }, []);

  const relayViaBle = useCallback(
    async (requestOrId) => {
      const requestRecord = await resolveRequestRecord(requestOrId);
      if (!requestRecord) {
        return { delivered: false, relayed: false, reason: 'Offline request record not found.' };
      }
      const envelope = buildRelayEnvelope(requestRecord, 'ble_gatt');
      const result = await sendPacketOverWebBluetooth(envelope);
      if (result.delivered) {
        await markRequestRelayedOnDevice(requestRecord.requestId, {
          peerName: result.peerName,
          channel: 'ble_gatt',
        });
        await refreshPendingCount();
        await recordOfflineNotification({
          notificationId: `local-ble-${requestRecord.requestId}`,
          incidentId: requestRecord.requestId,
          title: 'BLE Relay ACK Confirmed',
          body: `Forwarded ${requestRecord.category} SOS to peer "${result.peerName}" via Web Bluetooth GATT.`,
          priority: 'high',
          deliveryState: 'RELAYED_TO_DEVICE',
          url: '/citizen/relay-network',
        });
        toast.success(`BLE peer (${result.peerName}) confirmed receipt.`);
      } else {
        toast.warning(result.reason || 'BLE peer transfer did not complete.');
      }
      return result;
    },
    [refreshPendingCount, toast]
  );

  const relayViaLocalBroadcast = useCallback(
    async (requestOrId) => {
      const requestRecord = await resolveRequestRecord(requestOrId);
      if (!requestRecord) {
        return { delivered: false, relayed: false, acks: 0, reason: 'Offline request record not found.' };
      }
      const res = await broadcastPendingToLocalPeers(requestRecord);
      await refreshPendingCount();
      if (res.relayed) {
        await recordOfflineNotification({
          notificationId: `local-bc-${requestRecord.requestId}`,
          incidentId: requestRecord.requestId,
          title: 'D2D Peer Relay Confirmed',
          body: `Relayed ${requestRecord.category} SOS to ${res.acks} local SignalBridge peer context(s).`,
          priority: 'medium',
          deliveryState: 'RELAYED_TO_DEVICE',
          url: '/citizen/relay-network',
        });
        toast.success(`Peer ACK confirmed (${res.acks} window(s)).`);
      } else {
        toast.warning(res.reason || 'No peer browser window responded with an ACK.');
      }
      return res;
    },
    [refreshPendingCount, toast]
  );

  const relayViaShelterGateway = useCallback(
    async (requestOrId, gatewayUrl) => {
      const requestRecord = await resolveRequestRecord(requestOrId);
      if (!requestRecord) {
        return { delivered: false, relayed: false, reason: 'Offline request record not found.' };
      }
      const result = await relayToLocalShelterGateway(requestRecord, gatewayUrl);
      if (result.delivered) {
        await markRequestRelayedOnDevice(requestRecord.requestId, {
          peerName: gatewayUrl || 'Shelter Gateway',
          channel: 'shelter_gateway',
        });
        await refreshPendingCount();
        await recordOfflineNotification({
          notificationId: `local-gw-${requestRecord.requestId}`,
          incidentId: requestRecord.requestId,
          title: 'Shelter Gateway Confirmed Receipt',
          body: `Uploaded ${requestRecord.category} SOS to Shelter Gateway (${result.gatewayUrl}).`,
          priority: 'high',
          deliveryState: 'RELAYED_TO_DEVICE',
          url: '/citizen/relay-network',
        });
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
      onPacketReceived: ({ requestId, from, status }) => {
        if (status === 'imported') {
          refreshPendingCount();
          recordOfflineNotification({
            notificationId: `local-rx-${requestId}`,
            incidentId: requestId,
            title: 'Incoming D2D SOS Packet Received Offline',
            body: `Peer ${from} forwarded an offline emergency packet. Stored locally for carry/sync.`,
            priority: 'critical',
            deliveryState: 'RELAYED_TO_DEVICE',
            url: '/citizen/relay-network',
          });
          toast.info('Received store-and-forward SOS packet from local peer.');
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
      recordOfflineNotification({
        notificationId: `local-net-offline-${Date.now()}`,
        title: 'Offline Mode Active',
        body: 'Network disconnected. Emergency requests now save locally in IndexedDB for D2D relay & auto-sync.',
        priority: 'high',
        deliveryState: 'WAITING_FOR_CONNECTION',
        url: '/citizen/offline',
      });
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
        notifyOfflineSaved,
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
