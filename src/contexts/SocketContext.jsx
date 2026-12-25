import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useNetwork } from './NetworkContext';
import { useToast } from './ToastContext';
import { syncService } from '../services/syncService';
import {
  OFFLINE_NOTIF_EVENT,
  acknowledgeOfflineNotification,
  cacheServerNotifications,
  listOfflineNotifications,
  recordOfflineNotification,
  showSystemNotification,
} from '../offline/offlineNotificationStore';

const SocketContext = createContext(null);

function resolveSocketBaseUrl() {
  const apiEnv = import.meta.env.VITE_API_BASE_URL || '';
  if (apiEnv.startsWith('http')) {
    return apiEnv.replace(/\/api\/?$/, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

function isUnacknowledged(n) {
  return !n?.acknowledgedAt && n?.deliveryStatus !== 'acknowledged';
}

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const { isOnline } = useNetwork();
  const toast = useToast();
  const socketRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [browserPerm, setBrowserPerm] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const loadLocalInbox = useCallback(async () => {
    const items = await listOfflineNotifications();
    setNotifications(items);
    setUnreadCount(items.filter(isUnacknowledged).length);
    return items;
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!user || !navigator.onLine) {
      return loadLocalInbox();
    }
    try {
      const data = await syncService.listNotifications();
      const serverItems = data?.items || [];
      await cacheServerNotifications(serverItems);
      return loadLocalInbox();
    } catch {
      return loadLocalInbox();
    }
  }, [user, loadLocalInbox]);

  const acknowledgeNotification = useCallback(
    async (notificationId) => {
      const isLocal = String(notificationId || '').startsWith('local-');
      if (isLocal || !navigator.onLine || !user) {
        const localUpdated = await acknowledgeOfflineNotification(notificationId);
        if (localUpdated) {
          toast.info(
            navigator.onLine
              ? 'Local notification marked seen.'
              : 'Notification marked seen locally while offline.'
          );
          return localUpdated;
        }
      }

      try {
        const updated = await syncService.acknowledgeNotification(notificationId);
        await cacheServerNotifications([updated]);
        await loadLocalInbox();
        toast.success('Notification receipt acknowledged.');
        return updated;
      } catch (err) {
        const localUpdated = await acknowledgeOfflineNotification(notificationId);
        if (localUpdated) {
          toast.warning('Connection interrupted — receipt recorded locally in IndexedDB.');
          return localUpdated;
        }
        toast.error(err?.response?.data?.message || 'Unable to acknowledge notification.');
        return null;
      }
    },
    [user, loadLocalInbox, toast]
  );

  const enableBrowserNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      toast.warning('Browser Notification API is not supported on this device.');
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      await showSystemNotification(
        'SignalBridge Alerts Active',
        'Live alerts now work both online and for offline D2D / local queue events.'
      );
      toast.success('Live & offline emergency alerts enabled.');
    } else if (perm === 'denied') {
      toast.warning(
        'Browser notifications are blocked in site settings. In-app offline inbox and toast alerts remain active.'
      );
    } else {
      toast.info('Browser notification permission was not granted.');
    }
    return perm;
  }, [toast]);

  const sendTestNotification = useCallback(async () => {
    const entry = await recordOfflineNotification({
      notificationId: `local-test-${Date.now()}`,
      title: isOnline ? 'SignalBridge Alert Test (Online)' : 'Offline Alert Test Active',
      body: isOnline
        ? 'Notification pipeline verified! Alerts also persist in IndexedDB/local storage during offline outages.'
        : 'Offline mode alert verified! Saved in local storage & triggered without internet.',
      priority: 'high',
      deliveryState: isOnline ? 'SYNCED_TO_SERVER' : 'WAITING_FOR_CONNECTION',
      fireOsNotification: browserPerm === 'granted',
      url: '/citizen/offline',
    });
    toast.info(`${entry.title}: ${entry.body}`);
    return entry;
  }, [isOnline, browserPerm, toast]);

  useEffect(() => {
    loadLocalInbox();
    const onLocalUpdate = () => {
      loadLocalInbox();
    };
    window.addEventListener(OFFLINE_NOTIF_EVENT, onLocalUpdate);
    return () => {
      window.removeEventListener(OFFLINE_NOTIF_EVENT, onLocalUpdate);
    };
  }, [loadLocalInbox]);

  useEffect(() => {
    if (!user || !isOnline) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      loadLocalInbox();
      return undefined;
    }

    refreshNotifications();

    const socket = io(resolveSocketBaseUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('notification:new', async (evt) => {
      await refreshNotifications();
      const label = evt?.isEscalation ? 'ESCALATED Incident Alert' : 'New Emergency Dispatch';
      const body = `${evt?.category || 'Emergency'} — ${evt?.approximateLocation || 'Check dashboard'}`;
      toast.info(`${label}: ${evt?.category || 'emergency'} near ${evt?.approximateLocation || 'zone'}`);
      await showSystemNotification(`SignalBridge • ${label}`, body, {
        tag: evt?.notificationId || 'sb-dispatch',
        url: '/',
      });
    });

    socket.on('incident:escalated', () => {
      refreshNotifications();
    });

    socket.on('incident:updated', () => {
      refreshNotifications();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [user, isOnline, refreshNotifications, loadLocalInbox, toast]);

  return (
    <SocketContext.Provider
      value={{
        connected,
        notifications,
        unreadCount,
        browserPerm,
        refreshNotifications,
        acknowledgeNotification,
        enableBrowserNotifications,
        sendTestNotification,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
