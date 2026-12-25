import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

const STYLE_MAP = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  verified: 'bg-blue-100 text-blue-800 border-blue-200',
  assigned: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  acknowledged: 'bg-sky-100 text-sky-800 border-sky-200',
  accepted: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  in_progress: 'bg-sky-100 text-sky-800 border-sky-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  declined: 'bg-rose-100 text-rose-800 border-rose-200',
  unable_to_continue: 'bg-orange-100 text-orange-900 border-orange-300',
  escalated: 'bg-rose-100 text-rose-900 border-rose-300',
  unconfirmed: 'bg-amber-100 text-amber-900 border-amber-300',
  pending_sync: 'bg-amber-100 text-amber-800 border-amber-200',
  synced: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  sync_failed: 'bg-rose-100 text-rose-800 border-rose-200',
  conflict: 'bg-orange-100 text-orange-800 border-orange-200',
  online_created: 'bg-blue-100 text-blue-800 border-blue-200',
  // Canonical incident states
  NEW: 'bg-slate-100 text-slate-800 border-slate-300',
  PENDING: 'bg-amber-100 text-amber-900 border-amber-300',
  NOTIFIED: 'bg-sky-100 text-sky-900 border-sky-300',
  ACKNOWLEDGED: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  ACCEPTED: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  ASSIGNED: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  IN_PROGRESS: 'bg-blue-100 text-blue-900 border-blue-300',
  ESCALATED: 'bg-rose-100 text-rose-900 border-rose-400',
  RESOLVED: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
  UNVERIFIED: 'bg-amber-50 text-amber-900 border-amber-300',
  // Honest offline delivery states
  SAVED_LOCALLY: 'bg-amber-100 text-amber-900 border-amber-300',
  WAITING_FOR_CONNECTION: 'bg-amber-50 text-amber-900 border-amber-300',
  RELAY_AVAILABLE: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  RELAYED_TO_DEVICE: 'bg-sky-100 text-sky-900 border-sky-300',
  SYNCED_TO_SERVER: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  RECEIVED_BY_RESPONDER: 'bg-emerald-100 text-emerald-950 border-emerald-400',
  // Urgency & availability
  critical: 'bg-rose-100 text-rose-800 border-rose-300',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  unreviewed: 'bg-slate-100 text-slate-600 border-slate-200',
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  limited: 'bg-amber-100 text-amber-800 border-amber-200',
  depleted: 'bg-rose-100 text-rose-800 border-rose-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function StatusBadge({ value, namespace = 'statuses' }) {
  const { t } = useLanguage();
  const label = t(`${namespace}.${value}`, value);
  const color = STYLE_MAP[value] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${color}`}
    >
      {label}
    </span>
  );
}
