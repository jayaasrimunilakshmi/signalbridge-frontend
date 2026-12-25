import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BellRing,
  BrainCircuit,
  ClipboardCheck,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  LogOut,
  MapPin,
  Mic,
  Package,
  PackageCheck,
  PlusCircle,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  Siren,
  TrendingUp,
  UserCheck,
  UserCog,
  Users,
  Waves,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/navigation/Navbar';
import { OfflineBanner } from '../components/common/OfflineBanner';
import { PageTransition } from '../components/common/PageTransition';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useSocket } from '../contexts/SocketContext';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { connected, unreadCount } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const citizenMenu = [
    { to: '/citizen', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/citizen/create', label: t('citizen.createRequest'), icon: PlusCircle },
    { to: '/citizen/requests', label: t('citizen.myRequests'), icon: ClipboardList },
    { to: '/citizen/offline', label: t('citizen.offlineRequests'), icon: WifiOff },
    { to: '/citizen/relay-network', label: t('citizen.relayHub'), icon: GitBranch },
    { to: '/citizen/voice-assistant', label: 'Voice Assistant', icon: Mic },
    { to: '/citizen/emergency-alerts', label: 'Emergency Alerts', icon: BellRing },
    { to: '/settings', label: t('settings.navLabel'), icon: UserCog },
  ];

  const volunteerMenu = [
    { to: '/volunteer', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/volunteer/assigned', label: t('volunteer.assignedTasks'), icon: ClipboardList },
    { to: '/volunteer/available-tasks', label: 'Available Tasks', icon: ClipboardCheck },
    { to: '/volunteer/availability', label: 'My Availability', icon: Radio },
    { to: '/volunteer/resources', label: 'Resource Management', icon: Package },
    { to: '/citizen/relay-network', label: 'D2D Relay Hub', icon: GitBranch },
    { to: '/citizen/emergency-alerts', label: 'Emergency Alerts', icon: BellRing },
    { to: '/volunteer/history', label: t('volunteer.taskHistory'), icon: Activity },
    { to: '/volunteer/profile', label: t('settings.navLabel'), icon: UserCog },
  ];

  const buildResponderMenu = (basePath, baseLabel, BaseIcon) => [
    { to: basePath, label: baseLabel, icon: BaseIcon, end: true },
    { to: '/volunteer/assigned', label: 'Active Assignments', icon: ClipboardList },
    { to: '/volunteer/available-tasks', label: 'Eligible Incidents', icon: ClipboardCheck },
    { to: '/volunteer/availability', label: 'Duty & Location', icon: Radio },
    { to: '/citizen/relay-network', label: 'D2D Relay & Gateway', icon: GitBranch },
    { to: '/citizen/emergency-alerts', label: 'Zone Alerts', icon: BellRing },
    { to: '/volunteer/history', label: 'Completed History', icon: Activity },
    { to: '/settings', label: t('settings.navLabel'), icon: UserCog },
  ];

  const adminMenu = [
    { to: '/admin', label: 'Command Center', icon: LayoutDashboard, end: true },
    { to: '/admin/requests', label: 'All Emergency Requests', icon: ClipboardList },
    { to: '/admin/citizens', label: 'Citizen Management', icon: Users },
    { to: '/admin/volunteers', label: 'Responder Verification', icon: ShieldCheck },
    { to: '/admin/resources', label: t('admin.resourceManagement'), icon: Package },
    { to: '/admin/resource-intelligence', label: 'Resource Matching', icon: PackageCheck },
    { to: '/admin/ai-intelligence', label: 'AI Intelligence', icon: BrainCircuit },
    { to: '/admin/smart-dispatch', label: 'Multi-Responder Dispatch', icon: UserCheck },
    { to: '/admin/allocation', label: t('admin.requestAllocation'), icon: MapPin },
    { to: '/admin/sync', label: 'Sync, Alerts & Escalations', icon: RefreshCw },
    { to: '/admin/alerts', label: 'Emergency Alerts', icon: BellRing },
    { to: '/admin/predictions', label: 'Predictive Analytics', icon: TrendingUp },
    { to: '/admin/analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/admin/logs', label: 'Audit Logs', icon: Activity },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const menu =
    user?.role === 'admin'
      ? adminMenu
      : user?.role === 'volunteer'
      ? volunteerMenu
      : user?.role === 'police'
      ? buildResponderMenu('/police', 'Police Dispatch', Shield)
      : user?.role === 'ambulance'
      ? buildResponderMenu('/ambulance', 'EMS / Ambulance', Siren)
      : user?.role === 'rescue'
      ? buildResponderMenu('/rescue', 'Disaster Rescue', Waves)
      : citizenMenu;

  return (
    <div className="flex min-h-screen w-full flex-col bg-sb-bg text-sb-text">
      <Navbar />
      <OfflineBanner />
      <div className="flex w-full flex-1 flex-col gap-3 px-2 py-3 sm:px-3 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-64">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
            {user && (
              <div className="mb-3 rounded-xl bg-sb-navy p-3 text-white">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-wider text-sb-sky">{user.role}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-600/40 text-slate-300'
                    }`}
                  >
                    {connected ? 'Live WS' : 'Poll/Offline'}
                    {unreadCount > 0 ? ` • ${unreadCount}` : ''}
                  </span>
                </div>
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="truncate text-xs text-slate-300">{user.email}</p>
              </div>
            )}
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col" aria-label="Workspace menu">
              {menu.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-sb-blue text-white shadow-sm'
                          : 'text-sb-text hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex shrink-0 items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 lg:mt-3"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>{t('nav.logout')}</span>
                </button>
              )}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
