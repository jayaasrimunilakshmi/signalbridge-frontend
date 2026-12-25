import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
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
import { useSocket } from '../../contexts/SocketContext';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export function Navbar({ transparentHero = false }) {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 24 : false
  );
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { isOnline, pendingCount, syncing, triggerSync } = useNetwork();
  const socketCtx = useSocket();
  const unreadCount = socketCtx?.unreadCount || 0;
  const notifications = socketCtx?.notifications || [];
  const browserPerm = socketCtx?.browserPerm || 'default';
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'volunteer'
      ? '/volunteer'
      : user?.role === 'police'
      ? '/police'
      : user?.role === 'ambulance'
      ? '/ambulance'
      : user?.role === 'rescue'
      ? '/rescue'
      : '/citizen';

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate('/');
  };

  const handleSectionLink = (e, hashId) => {
    if (location.pathname === '/') {
      e.preventDefault();
      setOpen(false);
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        window.history.replaceState(null, '', `/#${hashId}`);
      }
    }
  };

  const navLinks = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/about', label: t('nav.about') },
    { to: '/#features', label: t('nav.features'), hash: 'features' },
    { to: '/#how-it-works', label: t('nav.howItWorks'), hash: 'how-it-works' },
    { to: dashboardPath, label: t('nav.dashboard') },
  ];

  const isOverlayAtTop = transparentHero && !scrolled && !open;

  return (
    <header
      className={`${
        transparentHero ? 'fixed inset-x-0 top-0' : 'sticky top-0'
      } z-50 transition-all duration-300 ${
        isOverlayAtTop
          ? 'border-b border-white/10 bg-gradient-to-b from-[#030712]/80 to-transparent text-white'
          : 'border-b border-white/10 bg-[#040B18]/95 text-white shadow-[0_10px_35px_rgba(3,7,18,0.45)] backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 font-bold tracking-tight text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sb-blue to-sky-500 shadow-glow transition group-hover:scale-105">
            <Radio className="h-4.5 w-4.5 text-white" />
          </span>
          <span className="text-base font-extrabold tracking-tight sm:text-lg">
            {t('common.appName')}
          </span>
        </Link>

        {/* Desktop Primary Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navLinks.map((item) => {
            if (item.hash) {
              const hashActive = location.pathname === '/' && location.hash === `#${item.hash}`;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleSectionLink(e, item.hash)}
                  aria-current={hashActive ? 'location' : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                    hashActive
                      ? 'bg-white/15 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-white/15 text-white shadow-inner'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Utility & Auth Cluster */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isOnline
                ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span>{isOnline ? t('common.online') : t('common.offline')}</span>
          </div>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={triggerSync}
              disabled={!isOnline || !user || syncing}
              className="inline-flex items-center gap-1.5 rounded-full bg-sb-amber px-2.5 py-1 text-[11px] font-bold text-sb-navy transition hover:bg-amber-400 disabled:opacity-60"
              title="Sync pending offline requests"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>
                {pendingCount} {t('common.syncPending')}
              </span>
            </button>
          )}

          <LanguageSwitcher dark />

          {/* Notification Bell Popover (Online & Offline) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Toggle notification alerts"
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sb-red px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 text-sb-text shadow-glass z-50">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-extrabold text-sb-navy">
                    Alerts ({unreadCount} unread)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {browserPerm !== 'granted' && browserPerm !== 'unsupported' ? (
                      <button
                        type="button"
                        onClick={() => socketCtx?.enableBrowserNotifications?.()}
                        className="rounded-lg bg-sb-navy px-2 py-1 text-[10px] font-bold text-white"
                      >
                        Enable OS Alerts
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => socketCtx?.sendTestNotification?.()}
                        className="rounded-lg bg-sb-blue px-2 py-1 text-[10px] font-bold text-white"
                      >
                        Test Alert
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-3 text-center text-xs text-sb-muted">
                      No notifications yet. Click &ldquo;Test Alert&rdquo; above to test.
                    </p>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.notificationId}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sb-navy">{n.title}</span>
                          {!n.acknowledgedAt && (
                            <button
                              type="button"
                              onClick={() => socketCtx?.acknowledgeNotification?.(n.notificationId)}
                              className="shrink-0 rounded bg-sb-navy px-1.5 py-0.5 text-[10px] font-bold text-white"
                            >
                              Seen
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 text-sb-muted">{n.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
                  <Link
                    to="/citizen/offline"
                    onClick={() => setNotifOpen(false)}
                    className="font-bold text-sb-blue hover:underline"
                  >
                    Offline Inbox
                  </Link>
                  <Link
                    to="/citizen/emergency-alerts"
                    onClick={() => setNotifOpen(false)}
                    className="font-bold text-sb-navy hover:underline"
                  >
                    Emergency Alerts
                  </Link>
                </div>
              </div>
            )}
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>{t('nav.dashboard')}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/15"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/citizen/offline"
                className="whitespace-nowrap rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
              >
                {t('nav.offlineQueue')}
              </Link>
              <Link
                to="/login"
                className="whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-sb-obsidian transition hover:bg-sky-100"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isOnline ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span>{isOnline ? t('common.online') : t('common.offline')}</span>
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-white/10 bg-[#040B18]/95 px-4 py-4 backdrop-blur-xl lg:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => {
                  if (item.hash) {
                    handleSectionLink(e, item.hash);
                  } else {
                    setOpen(false);
                  }
                }}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/resources"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              {t('nav.resources')}
            </Link>
            <Link
              to="/citizen/offline"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-sky-300 transition hover:bg-white/10"
            >
              {t('nav.offlineQueue')} ({pendingCount})
            </Link>
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <LanguageSwitcher dark />
            <div className="flex items-center gap-2">
              {browserPerm !== 'granted' && browserPerm !== 'unsupported' ? (
                <button
                  type="button"
                  onClick={() => socketCtx?.enableBrowserNotifications?.()}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200"
                >
                  <Bell className="h-3.5 w-3.5" /> Enable Alerts
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => socketCtx?.sendTestNotification?.()}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200"
                >
                  <Bell className="h-3.5 w-3.5" /> Test Alert ({unreadCount})
                </button>
              )}
            </div>
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-sb-blue px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-white/20 px-3 py-2 text-xs text-slate-200"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-sb-obsidian"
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
