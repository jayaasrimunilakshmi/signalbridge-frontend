import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setDevResetToken(res?.data?.devResetToken || '');
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-sb-amber">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-sb-navy">Forgot Password</h1>
        <p className="mt-1 text-sm text-sb-muted">
          Enter your email address. If an account exists, we will send a single-use reset link.
        </p>

        {submitted ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              If an account matches that email, a password reset link has been dispatched.
            </div>
            {devResetToken && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="font-bold">Local Dev Fallback Token</p>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(devResetToken)}`}
                  className="mt-2 inline-block rounded-lg bg-sb-navy px-3 py-2 font-semibold text-white"
                >
                  Open Password Reset Page
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sb-navy px-4 py-3 text-sm font-bold text-white"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-sb-muted">
          <Link to="/login" className="font-semibold text-sb-blue hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
