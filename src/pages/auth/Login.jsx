import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { loginFormSchema } from '../../validations/schemas';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export default function Login() {
  const { t } = useLanguage();
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
  });

  const getRoleDashboard = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'volunteer') return '/volunteer';
    if (role === 'police') return '/police';
    if (role === 'ambulance') return '/ambulance';
    if (role === 'rescue') return '/rescue';
    return '/citizen';
  };

  const isRouteAllowedForRole = (path, role) => {
    if (!path || path === '/login' || path === '/register') return false;
    if (path.startsWith('/admin')) return role === 'admin';
    if (path.startsWith('/volunteer')) return ['volunteer', 'police', 'ambulance', 'rescue'].includes(role);
    if (path.startsWith('/police')) return role === 'police';
    if (path.startsWith('/ambulance')) return role === 'ambulance';
    if (path.startsWith('/rescue')) return role === 'rescue';
    if (path.startsWith('/citizen')) return role === 'citizen';
    return true;
  };

  const onSubmit = async (values) => {
    setError('');
    clearSessionNotice();
    try {
      const user = await login(values);
      const from = location.state?.from?.pathname;
      if (isRouteAllowedForRole(from, user.role)) {
        navigate(from, { replace: true });
      } else {
        navigate(getRoleDashboard(user.role), { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sb-blue">
          <Lock className="h-4 w-4" /> HttpOnly Cookie Session
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-sb-navy">{t('auth.loginTitle')}</h1>

        {sessionNotice && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {sessionNotice}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="block text-sm font-semibold text-sb-text">{t('auth.email')}</label>
            <input
              type="email"
              {...register('email')}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
              placeholder="you@example.com"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-sb-text">{t('auth.password')}</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-sb-blue hover:underline">
                {t('auth.forgotPassword')}
              </Link>
            </div>
            <input
              type="password"
              {...register('password')}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
            />
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-sb-navy px-4 py-3 text-sm font-bold text-white transition hover:bg-sb-midnight disabled:opacity-60"
          >
            {isSubmitting ? t('common.loading') : t('nav.login')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-sb-muted">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-sb-blue hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      </div>
    </div>
  );
}
