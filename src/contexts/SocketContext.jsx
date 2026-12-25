import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useNetwork } from './NetworkContext';
import { useToast } from './ToastContext';
import { syncService } from '../services/syncService';

const SocketContext = createContext(null);

function resolveSocketBaseUrl() {
  const apiEnv = import.meta.env.VITE_API_BASE_URL || '';
  if (apiEnv.startsWith('http')) {
    return apiEnv.replace(/\/api\/?$/, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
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

  const refreshNotifications = useCallback(async () => {
    if (!user || !navigator.onLine) return;
    try {
      const data = await syncService.listNotifications();
      const items = data?.items || [];
      setNotifications(items);
      setUnreadCount(items.filter((n) => n.deliveryStatus !== 'acknowledged').length);
    } catch {
      // keep silent when offline
    }
  }, [user]);

  const acknowledgeNotification = useCallback(
    async (notificationId) => {
      try {
        const updated = await syncService.acknowledgeNotification(notificationId);
        setNotifications((prev) =>
          prev.map((n) => (n.notificationId === notificationId ? updated : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
        toast.success('Notification receipt acknowledged.');
        return updated;
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Unable to acknowledge notification.');
        return null;
      }
    },
    [toast]
  );

  const enableBrowserNotifications = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      toast.warning('Browser Notification API is not supported on this device.');
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      toast.success('Live emergency alerts enabled.');
    } else {
      toast.info('Browser notification permission was not granted.');
    }
    return perm;
  }, [toast]);

  useEffect(() => {
    if (!user || !isOnline) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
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

    socket.on('notification:new', (evt) => {
      refreshNotifications();
      const label = evt?.isEscalation ? 'ESCALATED Incident Alert' : 'New Emergency Dispatch';
      toast.info(`${label}: ${evt?.category || 'emergency'} near ${evt?.approximateLocation || 'zone'}`);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`SignalBridge • ${label}`, {
            body: `${evt?.category || 'Emergency'} — ${evt?.approximateLocation || 'Check dashboard'}`,
          });
        } catch {
          // ignore blocked notification
        }
      }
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
  }, [user, isOnline, refreshNotifications, toast]);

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
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
