import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
  Radio,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { isOnline, pendingCount, syncing, triggerSync } = useNetwork();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'volunteer'
      ? '/volunteer'
      : '/citizen';

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/resources', label: t('nav.resources') },
    { to: '/contact', label: t('nav.contact') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-sb-navy/95 text-white backdrop-blur-md">
      <div className="flex w-full items-center justify-between px-2 py-3 sm:px-3">
        <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sb-blue shadow-sm">
            <Radio className="h-5 w-5 text-white" />
          </span>
          <span className="text-lg font-extrabold">{t('common.appName')}</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Status & Auth */}
        <div className="hidden items-center gap-3 lg:flex">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isOnline
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isOnline ? t('common.online') : t('common.offline')}
          </div>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={triggerSync}
              disabled={!isOnline || !user || syncing}
              className="inline-flex items-center gap-1.5 rounded-full bg-sb-amber px-3 py-1 text-xs font-bold text-sb-navy transition hover:bg-amber-400 disabled:opacity-60"
              title="Sync pending offline requests"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {pendingCount} {t('common.syncPending')}
            </button>
          )}

          <LanguageSwitcher dark />

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sb-blue px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <LayoutDashboard className="h-4 w-4" />
                {t('nav.dashboard')}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/citizen/offline"
                className="rounded-lg border border-amber-400/40 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-400/10"
              >
                {t('nav.offlineQueue')}
              </Link>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-sb-blue px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center gap-2 lg:hidden">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/25 text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? t('common.online') : t('common.offline')}
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-200 hover:bg-white/10"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-white/10 bg-sb-midnight px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-white/15 text-white' : 'text-slate-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/citizen/offline"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-amber-300"
            >
              {t('nav.offlineQueue')} ({pendingCount})
            </Link>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
            <LanguageSwitcher dark />
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-sb-blue px-3.5 py-2 text-sm font-semibold text-white"
                >
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-white/20 px-3 py-2 text-sm text-slate-200"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/20 px-3.5 py-2 text-sm text-white"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-sb-blue px-3.5 py-2 text-sm font-semibold text-white"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
