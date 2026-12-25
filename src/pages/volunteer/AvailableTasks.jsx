import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, MapPin, ShieldAlert } from 'lucide-react';
import { volunteerService } from '../../services/volunteerService';
import { requestService } from '../../services/requestService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function AvailableTasks() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const isVerified =
    user?.responderVerificationStatus === 'verified' || user?.volunteerStatus === 'verified';

  const load = useCallback(() => {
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

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (requestId) => {
    setBusyId(requestId);
    try {
      await requestService.acceptIncident(requestId, `Accepted via responder queue by ${user?.name}`);
      toast.success('Incident locked & assigned to you cleanly.');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to claim incident.');
      load();
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="waterRescueBoat"
        badge="Verified Task Feed"
        title="Claim Incidents Matched Safely to Your Role & Training"
        purpose="Review open, verified emergency calls in your authorized scope and accept them with an atomic lock so two teams never collide on the same request."
        tamilSummary="இது எதற்கு: உங்கள் தகுதி மற்றும் பயிற்சிக்கு ஏற்ப ஒதுக்கப்படும் அவசர பணிகளைத் தேர்ந்தெடுத்துப் பொறுப்பேற்க."
        highlights={['Safety-Trained Flood Gate', 'Atomic Lock (No Conflicts)', 'Zero PII Exposed Early']}
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Eligible Responder Queue</h1>
        <p className="text-sm text-sb-muted">
          Filtered by coordinator verification, emergency category, and specialist safety training.
        </p>
      </div>

      {!isVerified && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sb-amber" />
          <span>
            Only coordinator-verified responders can claim incidents. Your current status is{' '}
            <strong className="uppercase">{user?.volunteerStatus}</strong>.
          </span>
        </div>
      )}

      {user?.role === 'volunteer' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sb-navy">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sb-blue" />
          <span>
            <strong>Safety Gate:</strong> Hazardous floodwater/swift-water rescue requests are routed
            to specialist rescue units or certified responders—never enter hazardous water without
            training.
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
          title="No unassigned eligible incidents"
          description="All matching requests in your category scope are currently assigned or resolved."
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
                  <StatusBadge
                    value={req.incidentState || 'PENDING'}
                    namespace="incidentStates"
                  />
                  <StatusBadge
                    value={req.verifiedUrgency || req.priority || 'unreviewed'}
                    namespace="urgency"
                  />
                </div>
              </div>
              <p className="mt-3 text-sm text-sb-text">{req.description}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-sb-muted">
                <MapPin className="h-3.5 w-3.5 text-sb-blue" /> {req.approximateLocation}
              </p>
              {isVerified && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={busyId === req.requestId}
                    onClick={() => handleAccept(req.requestId)}
                    className="rounded-lg bg-sb-blue px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-600 disabled:opacity-60"
                  >
                    {busyId === req.requestId ? 'Accepting...' : 'Accept Incident Atomically'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
