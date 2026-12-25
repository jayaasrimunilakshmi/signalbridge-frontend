import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, AlertCircle } from 'lucide-react';
import { authService } from '../../services/authService';
import { extractApiErrorMessage } from '../../config/apiConfig';

function normalizeSubmittedToken(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) {
    try {
      const parsed = new URL(val);
      return (parsed.searchParams.get('token') || '').trim() || val;
    } catch {
      return val;
    }
  }
  return val;
}

// Deduplicates auto-verification across React 18 StrictMode double-mounts in dev
const verificationRequests = new Map();

function verifyEmailOnce(token) {
  if (!verificationRequests.has(token)) {
    verificationRequests.set(token, authService.verifyEmail(token));
  }
  return verificationRequests.get(token);
}

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const urlEmail = searchParams.get('email') || '';
  const [token, setToken] = useState(urlToken);
  const [resendEmail, setResendEmail] = useState(urlEmail);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (urlEmail) {
      setResendEmail(urlEmail);
    }
  }, [urlEmail]);

  useEffect(() => {
    if (!urlToken) return;
    let active = true;
    setLoading(true);
    verifyEmailOnce(urlToken)
      .then(() => {
        if (active) {
          setStatus({ type: 'success', message: 'Your email has been verified! You can now sign in.' });
        }
      })
      .catch((err) => {
        verificationRequests.delete(urlToken);
        if (active) {
          setStatus({
            type: 'error',
            message: extractApiErrorMessage(err, 'Verification failed or link expired.'),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [urlToken]);

  const handleManualVerify = async (e) => {
    e.preventDefault();
    const cleaned = normalizeSubmittedToken(token);
    if (!cleaned) return;
    setLoading(true);
    try {
      await authService.verifyEmail(cleaned);
      setStatus({ type: 'success', message: 'Your email has been verified! You can now sign in.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: extractApiErrorMessage(err, 'Verification failed or link expired.'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    try {
      const res = await authService.resendVerification(resendEmail.trim());
      const devTok = res?.data?.devVerificationToken || res?.data?.emailDelivery?.devVerificationToken;
      const delivered = res?.data?.emailDelivery?.delivered !== false;

      if (!delivered) {
        setStatus({
          type: 'error',
          message:
            res?.message ||
            res?.data?.emailDelivery?.error ||
            'Email delivery service is not configured on the server yet.',
        });
      } else {
        setStatus({
          type: 'info',
          message: devTok
            ? `Verification link re-issued (local dev token: ${devTok}).`
            : 'If an unverified account exists for that email, a fresh verification link was sent to your inbox.',
        });
      }
    } catch (err) {
      setStatus({
        type: 'error',
        message: extractApiErrorMessage(err, 'Unable to resend verification right now.'),
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-sb-blue">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-sb-navy">Verify Email Address</h1>

        {loading && <p className="mt-3 text-sm text-sb-muted">Verifying your token...</p>}

        {status.message && (
          <div
            role="alert"
            aria-live="polite"
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
              status.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : status.type === 'info'
                ? 'border-blue-200 bg-blue-50 text-blue-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {status.type === 'success' ? (
          <Link
            to="/login"
            className="mt-6 inline-block w-full rounded-xl bg-sb-blue px-4 py-3 text-center text-sm font-bold text-white hover:bg-blue-600"
          >
            Sign In Now
          </Link>
        ) : (
          <>
            <form onSubmit={handleManualVerify} className="mt-5 space-y-3">
              <label htmlFor="verify-token" className="block text-xs font-semibold text-sb-muted">
                Verification Token
              </label>
              <input
                id="verify-token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste verification token"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-sb-navy px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>
            </form>

            <form onSubmit={handleResend} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <label htmlFor="resend-email" className="block text-xs font-semibold text-sb-muted">
                Need a fresh verification link?
              </label>
              <input
                id="resend-email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={resending}
                className="w-full rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-sb-text hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
