import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MapPin, ShieldCheck, UserCheck } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function SmartDispatch() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState('');
  const [assignmentType, setAssignmentType] = useState('primary');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async (reqId = '') => {
    setError('');
    try {
      const res = await syncService.getSmartDispatch(reqId);
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load smart dispatch recommendations.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelectRequest = (reqId) => {
    setFeedback('');
    setError('');
    load(reqId);
  };

  const handleConfirmDispatch = async (volunteerId, volunteerName) => {
    if (!data?.selectedRequest?.requestId) return;
    setError('');
    setFeedback('');
    try {
      await syncService.createAssignment({
        requestId: data.selectedRequest.requestId,
        volunteerId,
        assignmentType,
        notes: notes.trim() || `Dispatched (${assignmentType}) via Multi-Responder Match Engine.`,
      });
      const okMsg = `Coordinator confirmed assignment of ${volunteerName} to request ${data.selectedRequest.requestId.slice(0, 8)}...`;
      setFeedback(okMsg);
      toast.success(okMsg);
      setNotes('');
      await load('');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to assign volunteer.';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="controlRoom"
        badge="Smart Dispatch Engine"
        title="Match & Dispatch Primary and Backup Responders Safely"
        purpose="Ranks verified Police, Ambulance, Rescue teams, and Volunteers by specialty, workload, and proximity so the right primary and backup teams are dispatched without conflict."
        tamilSummary="இது எதற்கு: உதவித் தேவைப்படும் இடத்திற்கு தகுதியான காவல், ஆம்புலன்ஸ், மீட்புக் குழு மற்றும் தன்னார்வலர்களைத் தேர்வு செய்து அனுப்ப."
      />
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-sb-sky">
              <UserCheck className="h-3.5 w-3.5" /> Intelligent Volunteer Dispatch
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">Smart Volunteer Matching & Dispatch</h1>
            <p className="mt-1 text-xs text-slate-300">
              Engine: <code className="font-mono text-sb-sky">{data?.routingEngine || 'Loading...'}</code>
            </p>
          </div>
          <span className="rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
            Coordinator confirmation required before dispatch
          </span>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sb-success" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Open Requests */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-sb-navy">
            Select Open Request ({data?.openRequests?.length || 0})
          </h2>
          {!data?.openRequests?.length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-sb-muted">
              No unassigned open requests right now.
            </div>
          ) : (
            data.openRequests.map((req) => (
              <button
                key={req.requestId}
                type="button"
                onClick={() => handleSelectRequest(req.requestId)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  data?.selectedRequest?.requestId === req.requestId
                    ? 'border-sb-blue bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-sb-navy">{req.category}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge value={req.status} />
                    <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-sb-text">{req.description}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-sb-muted">
                  <MapPin className="h-3 w-3" /> {req.approximateLocation}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Recommended Volunteers */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="text-base font-bold text-sb-navy">
              Recommended Verified Responders (Police, EMS, Rescue &amp; Volunteers)
            </h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <select
                value={assignmentType}
                onChange={(e) => setAssignmentType(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-sb-navy"
              >
                <option value="primary">Primary Responder</option>
                <option value="backup">Backup Responder</option>
              </select>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional dispatch instructions for the selected unit..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
              />
            </div>

            <div className="mt-4 space-y-3">
              {!data?.selectedRequest ? (
                <p className="text-sm text-sb-muted">Select an open request to view responder rankings.</p>
              ) : !data?.recommendations?.length ? (
                <p className="text-sm text-amber-800">
                  No coordinator-verified eligible responders available yet. Verify responders in Responder Management.
                </p>
              ) : (
                data.recommendations.map((vol) => (
                  <div
                    key={vol.volunteerId}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-sb-navy">{vol.name}</span>
                        <span className="rounded bg-sb-navy px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {vol.role || 'volunteer'}
                        </span>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-sb-blue">
                          Match Score: {vol.score}
                        </span>
                        <StatusBadge value={vol.availability} />
                      </div>
                      <p className="mt-1 text-xs text-sb-muted">
                        Area: {vol.serviceArea} • Active Tasks: {vol.activeWorkload}
                        {vol.trainingCertifications?.length > 0 &&
                          ` • Certs: ${vol.trainingCertifications.join(', ')}`}
                      </p>
                      <p className="mt-1 text-[11px] text-sb-muted">{vol.reasons.join(' • ')}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleConfirmDispatch(vol.volunteerId, vol.name)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sb-success px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <ShieldCheck className="h-4 w-4" /> Dispatch {assignmentType === 'backup' ? 'Backup' : 'Primary'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
