import React, { createContext, useContext, useMemo, useState } from 'react';
import { en } from '../locales/en';
import { ta } from '../locales/ta';

const DICTIONARIES = { en, ta };
const STORAGE_KEY = 'signalbridge_lang';

const LanguageContext = createContext(null);

function getByPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (lang) => {
    const next = lang === 'ta' ? 'ta' : 'en';
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage failures
    }
  };

  const value = useMemo(() => {
    const dict = DICTIONARIES[language] || en;
    const t = (key, fallback) => {
      const resolved = getByPath(dict, key);
      if (resolved !== undefined) return resolved;
      const enFallback = getByPath(en, key);
      return enFallback !== undefined ? enFallback : fallback || key;
    };
    return { language, setLanguage, t };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
