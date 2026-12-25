import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export function LanguageSwitcher({ dark = false }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-300/30 bg-white/10 p-0.5 text-xs font-medium">
      <Languages className={`ml-1.5 h-3.5 w-3.5 ${dark ? 'text-slate-300' : 'text-sb-muted'}`} />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`rounded-md px-2 py-1 transition ${
          language === 'en'
            ? 'bg-sb-blue text-white'
            : dark
            ? 'text-slate-200 hover:bg-white/10'
            : 'text-sb-text hover:bg-slate-200'
        }`}
        aria-label="Switch language to English"
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ta')}
        className={`rounded-md px-2 py-1 transition ${
          language === 'ta'
            ? 'bg-sb-blue text-white'
            : dark
            ? 'text-slate-200 hover:bg-white/10'
            : 'text-sb-text hover:bg-slate-200'
        }`}
        aria-label="Switch language to Tamil"
      >
        தமிழ்
      </button>
    </div>
  );
}
