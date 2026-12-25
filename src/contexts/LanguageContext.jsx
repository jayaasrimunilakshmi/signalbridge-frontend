import React, { createContext, useContext, useMemo } from 'react';
import { en } from '../locales/en';

const STORAGE_KEY = 'signalbridge_lang';

const LanguageContext = createContext(null);

function getByPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, 'en');
      document.documentElement.lang = 'en';
    }
  } catch {
    // Ignore storage failures
  }

  const value = useMemo(() => {
    const t = (key, fallback) => {
      const enVal = getByPath(en, key);
      return enVal !== undefined ? enVal : fallback || key;
    };
    return { language: 'en', setLanguage: () => {}, t };
  }, []);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
