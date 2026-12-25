import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, Mail, ShieldCheck } from 'lucide-react';
import { registerFormSchema } from '../../validations/schemas';
import { authService } from '../../services/authService';
import { useLanguage } from '../../contexts/LanguageContext';
import { PHOTO_CATALOG } from '../../utils/mediaCatalog';
import { extractApiErrorMessage } from '../../config/apiConfig';

export default function Register() {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const initialRole = ['citizen', 'volunteer', 'police', 'ambulance', 'rescue'].includes(roleParam)
    ? roleParam
    : 'citizen';

  const [serverError, setServerError] = useState('');
  const [serverErrorCode, setServerErrorCode] = useState('');
  const [lastSubmittedEmail, setLastSubmittedEmail] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    mode: 'onBlur',
    defaultValues: {
      role: initialRole,
      preferredLanguage: language || 'en',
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
    setServerErrorCode('');
    setLastSubmittedEmail(values.email || '');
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
      setServerErrorCode(err?.response?.data?.code || '');
      setServerError(
        extractApiErrorMessage(
          err,
          'Unable to complete registration. Please check your details and try again.'
        )
      );
    }
  };

  if (successData) {
    const registeredUser = successData?.user || {};
    const devToken = successData?.emailDelivery?.devVerificationToken;
    const isAutoVerified = Boolean(registeredUser.isEmailVerified);
    const isDelivered = successData?.emailDelivery?.delivered !== false;
    const deliveryError = successData?.emailDelivery?.error || '';
    const isPreviewOnly = Boolean(successData?.emailDelivery?.previewOnly);
    const isResponder = ['volunteer', 'police', 'ambulance', 'rescue'].includes(registeredUser.role);

    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-sb-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-sb-navy">
            {isAutoVerified ? 'Account created' : isDelivered ? 'Check your email' : 'Account created (verification pending)'}
          </h1>
          <p className="mt-2 text-sm text-sb-muted">
            {isAutoVerified
              ? 'Your SignalBridge account has been registered and activated. You can sign in now.'
              : isDelivered && !isPreviewOnly
              ? `We sent a verification link to ${registeredUser.email}. Open your inbox (or spam folder) and verify your email before signing in.`
              : isPreviewOnly && devToken
              ? 'Your account has been created. Use the local development verification button below before signing in.'
              : deliveryError ||
                'Your account has been saved in the database, but the verification email could not be sent right now.'}
          </p>

          {!isAutoVerified && !isDelivered && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <p className="font-semibold">Your registration is safely saved — activate when email delivery is ready:</p>
              <p className="mt-1">
                Once an HTTPS email provider (Brevo / Resend / Amazon SES) or demo auto-verify is active on the backend, click Resend Verification Email below without re-registering.
              </p>
            </div>
          )}

          {isResponder && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-sb-navy">
              Responder verification status:{' '}
              <span className="font-bold uppercase">
                {registeredUser.responderVerificationStatus || 'pending'}
              </span>
              . Coordinator approval is required before operational dispatch access is unlocked.
            </div>
          )}

          {devToken && !isAutoVerified && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <p className="font-bold">Local Development Email Fallback Active (AWS SES / SMTP not configured)</p>
              <p className="mt-1">
                In production, configured SMTP or Amazon SES sends this link to your inbox. For local testing, click below to verify immediately:
              </p>
              <Link
                to={`/verify-email?token=${encodeURIComponent(devToken)}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-2 font-semibold text-white hover:bg-sb-midnight"
              >
                <Mail className="h-3.5 w-3.5" /> Verify Email Now
              </Link>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center rounded-xl bg-sb-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              Proceed to Sign In →
            </Link>
            {!isAutoVerified && (
              <Link
                to={`/verify-email${registeredUser.email ? `?email=${encodeURIComponent(registeredUser.email)}` : ''}`}
                className="inline-flex items-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-sb-navy hover:bg-slate-50"
              >
                Resend Verification Email
              </Link>
            )}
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
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <p>{serverError}</p>
              {serverErrorCode === 'REGISTRATION_CONFLICT' && (
                <div className="mt-2 flex flex-wrap gap-3 border-t border-rose-200/80 pt-2 text-xs">
                  <Link to="/login" className="font-semibold text-sb-blue underline hover:text-sb-navy">
                    Sign in →
                  </Link>
                  <Link
                    to={`/verify-email${lastSubmittedEmail ? `?email=${encodeURIComponent(lastSubmittedEmail)}` : ''}`}
                    className="font-semibold text-sb-blue underline hover:text-sb-navy"
                  >
                    Resend verification email →
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} method="post" className="mt-6 space-y-4" noValidate>
            <fieldset>
              <legend className="block text-sm font-semibold text-sb-text">{t('auth.role')}</legend>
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
              {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role.message}</p>}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-name" className="block text-sm font-semibold text-sb-text">
                  {t('auth.fullName')} <span aria-hidden="true">*</span>
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  required
                  aria-invalid={errors.name ? 'true' : 'false'}
                  {...register('name')}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                  placeholder="Aarav Kumar"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
              </div>

              <div>
                <label htmlFor="register-language" className="block text-sm font-semibold text-sb-text">
                  {t('auth.preferredLanguage')}
                </label>
                <select
                  id="register-language"
                  {...register('preferredLanguage')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                >
                  <option value="en">{t('common.english')}</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-email" className="block text-sm font-semibold text-sb-text">
                  {t('auth.email')} <span aria-hidden="true">*</span>
                </label>
                <input
                  id="register-email"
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
                <label htmlFor="register-phone" className="block text-sm font-semibold text-sb-text">
                  {t('auth.phone')}
                </label>
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  aria-invalid={errors.phone ? 'true' : 'false'}
                  {...register('phone')}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                  placeholder="+91 98765 43210"
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
              </div>
            </div>

            {isResponderRole && (
              <div className="space-y-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-4">
                <div>
                  <label htmlFor="register-service-area" className="block text-sm font-semibold text-sb-text">
                    {t('auth.serviceArea')}
                  </label>
                  <input
                    id="register-service-area"
                    type="text"
                    aria-invalid={errors.serviceArea ? 'true' : 'false'}
                    {...register('serviceArea')}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                    placeholder="e.g., South Chennai / Velachery / Tambaram"
                  />
                  {errors.serviceArea && (
                    <p className="mt-1 text-xs text-rose-600">{errors.serviceArea.message}</p>
                  )}
                </div>

                {selectedRole !== 'volunteer' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="register-department" className="block text-sm font-semibold text-sb-text">
                        {t('auth.department')}
                      </label>
                      <input
                        id="register-department"
                        type="text"
                        aria-invalid={errors.department ? 'true' : 'false'}
                        {...register('department')}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                        placeholder="Station / Hospital / Disaster Unit"
                      />
                      {errors.department && (
                        <p className="mt-1 text-xs text-rose-600">{errors.department.message}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="register-badge" className="block text-sm font-semibold text-sb-text">
                        {t('auth.badgeReference')}
                      </label>
                      <input
                        id="register-badge"
                        type="text"
                        aria-invalid={errors.badgeReference ? 'true' : 'false'}
                        {...register('badgeReference')}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sb-blue focus:outline-none"
                        placeholder="Registry / Duty ID"
                      />
                      {errors.badgeReference && (
                        <p className="mt-1 text-xs text-rose-600">{errors.badgeReference.message}</p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="register-certifications" className="block text-sm font-semibold text-sb-text">
                    {t('auth.certifications')}
                  </label>
                  <input
                    id="register-certifications"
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
                <label htmlFor="register-password" className="block text-sm font-semibold text-sb-text">
                  {t('auth.password')} <span aria-hidden="true">*</span>
                </label>
                <div className="relative mt-1">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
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
                <p className="mt-1 text-[11px] text-sb-muted">
                  Min 8 chars with uppercase, lowercase, and a number.
                </p>
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
              </div>

              <div>
                <label htmlFor="register-confirm-password" className="block text-sm font-semibold text-sb-text">
                  {t('auth.confirmPassword')} <span aria-hidden="true">*</span>
                </label>
                <div className="relative mt-1">
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                    {...register('confirmPassword')}
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm focus:border-sb-blue focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-pressed={showConfirmPassword}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-sb-navy"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-1 text-xs text-sb-muted">
              <input
                type="checkbox"
                {...register('acceptedTerms')}
                className="mt-0.5 accent-sb-blue"
                aria-invalid={errors.acceptedTerms ? 'true' : 'false'}
              />
              <span>{t('auth.acceptTerms')}</span>
            </label>
            {errors.acceptedTerms && (
              <p className="text-xs text-rose-600">{errors.acceptedTerms.message}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-sb-blue px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creating account...' : t('nav.register')}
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
