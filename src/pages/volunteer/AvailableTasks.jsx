import React, { useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, MapPin } from 'lucide-react';
import { volunteerService } from '../../services/volunteerService';
import { useAuth } from '../../contexts/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

export default function AvailableTasks() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    volunteerService
      .listAvailableRequests({ limit: 30 })
      .then((data) => setRequests(data?.items || []))
      .catch((err) => {
        setError(
          err?.response?.data?.message || 'Unable to load verified operational tasks.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Available Verified Requests</h1>
        <p className="text-sm text-sb-muted">
          Coordinator-verified community requests awaiting dispatch. Private citizen identities are omitted.
        </p>
      </div>

      {user?.volunteerStatus !== 'verified' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
          <span>
            Only coordinator-verified volunteers can inspect verified community requests. Your
            current status is <strong className="uppercase">{user?.volunteerStatus}</strong>.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
      ) : !error && requests.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No unassigned verified requests"
          description="All currently verified requests have been assigned or completed."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((req) => (
            <div key={req.requestId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-sb-navy px-2.5 py-1 text-xs font-bold uppercase text-white">
                  {req.category}
                </span>
                <div className="flex gap-1.5">
                  <StatusBadge value={req.status} />
                  <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                </div>
              </div>
              <p className="mt-3 text-sm text-sb-text">{req.description}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-sb-muted">
                <MapPin className="h-3.5 w-3.5 text-sb-blue" /> {req.approximateLocation}
              </p>
              <p className="mt-2 text-[11px] text-sb-muted">
                Coordinators assign verified volunteers via Smart Dispatch.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
