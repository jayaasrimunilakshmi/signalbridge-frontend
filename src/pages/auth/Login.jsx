import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { loginFormSchema } from '../../validations/schemas';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { PHOTO_CATALOG } from '../../utils/mediaCatalog';
import { extractApiErrorMessage } from '../../config/apiConfig';

export default function Login() {
  const { t } = useLanguage();
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [attemptedEmail, setAttemptedEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    mode: 'onBlur',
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
    if (!path || path === '/login' || path === '/register' || path === '/dashboard') return false;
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
    setErrorCode('');
    setAttemptedEmail(values.email || '');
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
      setErrorCode(err?.response?.data?.code || '');
      setError(extractApiErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="relative h-32 w-full bg-slate-900">
          <img
            src={PHOTO_CATALOG.controlRoom.src}
            alt={PHOTO_CATALOG.controlRoom.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040B18]/90 via-[#040B18]/35 to-transparent" />
          <div className="absolute bottom-2.5 left-4 right-4 text-white">
            <p className="text-[11px] font-bold text-sb-sky uppercase tracking-wider">
              Role-Based Access
            </p>
            <p className="text-xs text-slate-200">
              Sign in to access Citizen, Volunteer, Police, EMS, Rescue, or Control Center views.
            </p>
          </div>
        </div>
        <div className="p-6 sm:p-8">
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
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <p>{error}</p>
              {errorCode === 'EMAIL_NOT_VERIFIED' && (
                <div className="mt-2 border-t border-rose-200/80 pt-2 text-xs">
                  <Link
                    to={`/verify-email${attemptedEmail ? `?email=${encodeURIComponent(attemptedEmail)}` : ''}`}
                    className="font-semibold text-sb-blue underline hover:text-sb-navy"
                  >
                    Resend verification email or enter verification token →
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} method="post" className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-sb-text">
                {t('auth.email')}
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                required
                aria-invalid={errors.email ? 'true' : 'false'}
                {...register('email')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                placeholder="you@example.com"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-semibold text-sb-text">
                  {t('auth.password')}
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-sb-blue hover:underline">
                  {t('auth.forgotPassword')}
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  aria-invalid={errors.password ? 'true' : 'false'}
                  {...register('password')}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm focus:border-sb-blue focus:outline-none"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-sb-navy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-sb-navy px-4 py-3 text-sm font-bold text-white transition hover:bg-sb-midnight disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : t('nav.login')}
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
    </div>
  );
}
