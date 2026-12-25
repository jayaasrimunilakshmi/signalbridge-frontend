import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { useLanguage } from './LanguageContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const { setLanguage } = useLanguage();

  const refreshSession = useCallback(async () => {
    try {
      await authService.initCsrf();
      const res = await authService.getSession();
      const loadedUser = res?.data?.user || null;
      setUser(loadedUser);
      if (loadedUser?.preferredLanguage) {
        setLanguage(loadedUser.preferredLanguage);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setLanguage]);

  useEffect(() => {
    if (navigator.onLine) {
      refreshSession();
    } else {
      setLoading(false);
    }
  }, [refreshSession]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setSessionNotice('Your session expired. Please sign in again.');
    };
    window.addEventListener('signalbridge:session-expired', handleExpired);
    return () => window.removeEventListener('signalbridge:session-expired', handleExpired);
  }, []);

  const login = async (credentials) => {
    setSessionNotice('');
    const res = await authService.login(credentials);
    const loggedUser = res?.data?.user || null;
    setUser(loggedUser);
    if (loggedUser?.preferredLanguage) {
      setLanguage(loggedUser.preferredLanguage);
    }
    return loggedUser;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local state regardless
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        sessionNotice,
        clearSessionNotice: () => setSessionNotice(''),
        login,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
