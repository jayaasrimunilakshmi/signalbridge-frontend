import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-white/10 bg-[#030712] text-slate-300">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sb-blue to-sky-500">
                <Radio className="h-4 w-4 text-white" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">{t('common.appName')}</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              {t('common.tagline')}
            </p>
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200/90">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sb-amber" />
              <span>{t('common.disclaimerEmergency')}</span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Navigation</h4>
            <ul className="mt-3.5 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-white">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-white">
                  {t('nav.about')}
                </Link>
              </li>
              <li>
                <Link to="/#features" className="transition hover:text-white">
                  {t('nav.features')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition hover:text-white">
                  {t('nav.howItWorks')}
                </Link>
              </li>
              <li>
                <Link to="/resources" className="transition hover:text-white">
                  {t('nav.resources')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Offline Resilience</h4>
            <ul className="mt-3.5 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/citizen/offline" className="transition hover:text-white">
                  {t('citizen.offlineRequests')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/create" className="transition hover:text-white">
                  {t('citizen.createRequest')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/qr-scan" className="transition hover:text-white">
                  {t('citizen.qrScanner')}
                </Link>
              </li>
              <li>
                <Link to="/citizen/relay-network" className="transition hover:text-white">
                  Multi-Hop QR Relay
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Operations</h4>
            <ul className="mt-3.5 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/login" className="transition hover:text-white">
                  {t('nav.login')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-white">
                  {t('nav.register')}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-white">
                  {t('nav.contact')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} SignalBridge Community Resilience Platform.</p>
          <p>Offline-First PWA, Cryptographic QR Relay & Coordinated Dispatch Architecture.</p>
        </div>
      </div>
    </footer>
  );
}
