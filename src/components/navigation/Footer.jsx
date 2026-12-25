import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-sb-navy text-slate-300">
      <div className="w-full px-2 py-10 sm:px-3">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sb-blue">
                <Radio className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold">{t('common.appName')}</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-300">{t('common.tagline')}</p>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sb-amber" />
              <span>{t('common.disclaimerEmergency')}</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-white">
                  {t('nav.about')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white">
                  {t('nav.howItWorks')}
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-white">
                  {t('nav.resources')}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  {t('nav.contact')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Offline Tools</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/citizen/offline" className="hover:text-white">
                  {t('citizen.offlineRequests')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/create" className="hover:text-white">
                  {t('citizen.createRequest')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/qr-scan" className="hover:text-white">
                  {t('citizen.qrScanner')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} SignalBridge Community Resilience Platform.</p>
          <p>Built with Offline-First PWA, QR Relay & AWS Cloud Architecture.</p>
        </div>
      </div>
    </footer>
  );
}
