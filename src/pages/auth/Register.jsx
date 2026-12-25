import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { registerFormSchema } from '../../validations/schemas';
import { authService } from '../../services/authService';
import { useLanguage } from '../../contexts/LanguageContext';
import { PHOTO_CATALOG } from '../../utils/mediaCatalog';

export default function Register() {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const initialRole = ['citizen', 'volunteer', 'police', 'ambulance', 'rescue'].includes(roleParam)
    ? roleParam
    : 'citizen';

  const [serverError, setServerError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      role: initialRole,
      preferredLanguage: language,
      acceptedTerms: false,
      phone: '',
      serviceArea: '',
      department: '',
      badgeReference: '',
      certificationsText: '',
    },
  });

  const selectedRole = watch('role');
  const isResponderRole = ['volunteer', 'police', 'ambulance', 'rescue'].includes(selectedRole);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const trainingCertifications = (values.certificationsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        ...values,
        trainingCertifications,
        volunteerSkills: selectedRole === 'volunteer' ? trainingCertifications : [],
      };
      delete payload.certificationsText;
      const res = await authService.register(payload);
      setSuccessData(res?.data || {});
    } catch (err) {
      setServerError(err?.response?.data?.message || t('errors.generic'));
    }
  };

  if (successData) {
    const devToken = successData?.emailDelivery?.devVerificationToken;
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-sb-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-sb-navy">Check your email</h1>
          <p className="mt-2 text-sm text-sb-muted">
            Your account has been created. Please verify your email address before signing in.
          </p>

          {devToken && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="font-bold">Local Development Email Fallback Active (AWS SES not configured)</p>
              <p className="mt-1">
                In production, Amazon SES sends this link to your inbox. For local testing, click
                below to verify immediately:
              </p>
              <Link
                to={`/verify-email?token=${encodeURIComponent(devToken)}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-2 font-semibold text-white hover:bg-sb-midnight"
              >
                <Mail className="h-3.5 w-3.5" /> Verify Email Now
              </Link>
            </div>
          )}

          <div className="mt-6">
            <Link to="/login" className="text-sm font-semibold text-sb-blue hover:underline">
              Proceed to Sign In →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="relative h-32 w-full bg-slate-900">
          <img
            src={PHOTO_CATALOG.volunteersSupplies.src}
            alt={PHOTO_CATALOG.volunteersSupplies.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040B18]/90 via-[#040B18]/35 to-transparent" />
          <div className="absolute bottom-2.5 left-4 right-4 text-white">
            <p className="text-[11px] font-bold text-sb-sky uppercase tracking-wider">
              Join Emergency Network
            </p>
            <p className="text-xs text-slate-200">
              Citizens get one-tap SOS &amp; offline queues; Responders receive verified category dispatches.
            </p>
          </div>
        </div>
        <div className="p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sb-blue">
          <ShieldCheck className="h-4 w-4" /> Secure Registration
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-sb-navy">{t('auth.registerTitle')}</h1>
        <p className="mt-1 text-sm text-sb-muted">
          Register as a Citizen, Community Volunteer, Police Unit, Ambulance/EMS, or Disaster Rescue Team. Official responder accounts require Coordinator verification before operational dispatch.
        </p>

        {serverError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="block text-sm font-semibold text-sb-text">{t('auth.role')}</label>
            <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                { value: 'citizen', label: t('auth.citizen') },
                { value: 'volunteer', label: t('auth.volunteer') },
                { value: 'police', label: t('auth.police') },
                { value: 'ambulance', label: t('auth.ambulance') },
                { value: 'rescue', label: t('auth.rescue') },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                    selectedRole === opt.value
                      ? 'border-sb-blue bg-blue-50 text-sb-navy'
                      : 'border-slate-200 text-sb-muted hover:bg-slate-50'
                  }`}
                >
                  <input type="radio" value={opt.value} {...register('role')} className="accent-sb-blue" />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-sb-text">{t('auth.fullName')}</label>
              <input
                type="text"
                {...register('name')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                placeholder="Aarav Kumar"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-sb-text">{t('auth.preferredLanguage')}</label>
              <select
                {...register('preferredLanguage')}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
              >
                <option value="en">{t('common.english')}</option>
                <option value="ta">{t('common.tamil')}</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              <label className="block text-sm font-semibold text-sb-text">{t('auth.phone')}</label>
              <input
                type="tel"
                {...register('phone')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {isResponderRole && (
            <div className="space-y-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-4">
              <div>
                <label className="block text-sm font-semibold text-sb-text">{t('auth.serviceArea')}</label>
                <input
                  type="text"
                  {...register('serviceArea')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                  placeholder="e.g., South Chennai / Velachery / Tambaram"
                />
              </div>

              {selectedRole !== 'volunteer' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-semibold text-sb-text">{t('auth.department')}</label>
                    <input
                      type="text"
                      {...register('department')}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                      placeholder="Station / Hospital / Disaster Unit"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-sb-text">{t('auth.badgeReference')}</label>
                    <input
                      type="text"
                      {...register('badgeReference')}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                      placeholder="Registry / Duty ID"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-sb-text">{t('auth.certifications')}</label>
                <input
                  type="text"
                  {...register('certificationsText')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                  placeholder="e.g., first-aid, swift-water-rescue, emt, medical"
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-sb-text">{t('auth.password')}</label>
              <input
                type="password"
                {...register('password')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-sb-text">{t('auth.confirmPassword')}</label>
              <input
                type="password"
                {...register('confirmPassword')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 pt-1 text-xs text-sb-muted">
            <input type="checkbox" {...register('acceptedTerms')} className="mt-0.5 accent-sb-blue" />
            <span>{t('auth.acceptTerms')}</span>
          </label>
          {errors.acceptedTerms && (
            <p className="text-xs text-rose-600">{errors.acceptedTerms.message}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-sb-blue px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-600 disabled:opacity-60"
          >
            {isSubmitting ? t('common.loading') : t('nav.register')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-sb-muted">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-sb-blue hover:underline">
            {t('nav.login')}
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
