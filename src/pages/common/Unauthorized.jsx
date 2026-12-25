import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Unauthorized({ requiredRoles = [] }) {
  const { user, logout } = useAuth();

  const homePath =
    user?.role === 'admin' ? '/admin' : user?.role === 'volunteer' ? '/volunteer' : '/citizen';

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-sb-red">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-sb-red">
          HTTP 403 • Access Denied
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-sb-navy">
          You do not have permission to access this workspace
        </h1>
        <p className="mt-2 text-sm text-sb-muted">
          You are currently signed in as{' '}
          <strong className="uppercase text-sb-navy">{user?.role || 'guest'}</strong>.
          {requiredRoles.length > 0 && (
            <>
              {' '}
              This module is restricted to{' '}
              <strong className="uppercase text-sb-navy">{requiredRoles.join(' / ')}</strong> accounts.
            </>
          )}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={homePath}
            className="inline-flex items-center gap-2 rounded-xl bg-sb-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-sb-midnight"
          >
            <ArrowLeft className="h-4 w-4" /> Go to My Dashboard
          </Link>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-sb-text hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
