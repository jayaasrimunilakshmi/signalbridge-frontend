import React, { useCallback, useEffect, useState } from 'react';
import { UserCheck } from 'lucide-react';
import { requestService } from '../../services/requestService';
import { syncService } from '../../services/syncService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function RequestAllocation() {
  const [requests, setRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedVol, setSelectedVol] = useState({});
  const [assignmentTypeMap, setAssignmentTypeMap] = useState({});
  const [notes, setNotes] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [reqData, volData, assignData] = await Promise.all([
      requestService.list({ limit: 50 }),
      syncService.listVolunteers({ volunteerStatus: 'verified' }),
      syncService.listAssignments(),
    ]);
    const assignable = (reqData?.items || []).filter((r) =>
      ['pending', 'verified', 'assigned'].includes(r.status)
    );
    setRequests(assignable);
    setVolunteers(volData?.items || []);
    setAssignments(assignData?.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (requestId) => {
    setError('');
    setMessage('');
    const volunteerId = selectedVol[requestId] || volunteers[0]?.id;
    const assignmentType = assignmentTypeMap[requestId] || 'primary';
    if (!volunteerId) {
      setError('No verified responder selected.');
      return;
    }
    try {
      await syncService.createAssignment({
        requestId,
        volunteerId,
        assignmentType,
        notes: notes[requestId] || '',
      });
      setMessage(`Assigned ${assignmentType} responder to request ${requestId.slice(0, 8)}... successfully.`);
      load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to assign responder.');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="waterRescueBoat"
        badge="Direct Task Allocation"
        title="Assign Specific Field Units to Open Incidents"
        purpose="Manually assign Primary or Backup units directly to pending, verified, or escalated emergency requests with mission notes."
        tamilSummary="இது எதற்கு: நேரடியாகப் பணிகளை முதன்மை அல்லது கூடுதல் மீட்புக் குழுக்களுக்குப் பிரித்து ஒதுக்க."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Multi-Responder Request Allocation</h1>
        <p className="text-sm text-sb-muted">
          Dispatch primary or backup responders across verified Volunteer, Police, Ambulance, and Rescue teams.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-sb-muted">
          Unassigned Pending / Verified Requests ({requests.length})
        </h2>
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-sb-muted">
            All open requests are currently assigned or completed.
          </div>
        ) : (
          requests.map((req) => (
            <div key={req.requestId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-sb-navy px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                    {req.category}
                  </span>
                  <StatusBadge value={req.status} />
                  <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                </div>
                <span className="text-xs text-sb-muted">{req.approximateLocation}</span>
              </div>
              <p className="mt-2 text-sm text-sb-text">{req.description}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <select
                  value={selectedVol[req.requestId] || volunteers[0]?.id || ''}
                  onChange={(e) =>
                    setSelectedVol({ ...selectedVol, [req.requestId]: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {volunteers.length === 0 ? (
                    <option value="">No verified responders available</option>
                  ) : (
                    volunteers.map((v) => (
                      <option key={v.id} value={v.id}>
                        [{String(v.role || 'volunteer').toUpperCase()}] {v.name} ({v.volunteerAvailability} — {v.serviceArea || 'General'})
                      </option>
                    ))
                  )}
                </select>
                <select
                  value={assignmentTypeMap[req.requestId] || 'primary'}
                  onChange={(e) =>
                    setAssignmentTypeMap({ ...assignmentTypeMap, [req.requestId]: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="primary">Primary Unit</option>
                  <option value="backup">Backup Unit</option>
                </select>
                <input
                  type="text"
                  placeholder="Dispatch notes..."
                  value={notes[req.requestId] || ''}
                  onChange={(e) => setNotes({ ...notes, [req.requestId]: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={volunteers.length === 0}
                  onClick={() => handleAssign(req.requestId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <UserCheck className="h-3.5 w-3.5" /> Assign Responder
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">Recent Assignments ({assignments.length})</h2>
        <div className="mt-3 space-y-2">
          {assignments.slice(0, 15).map((a) => (
            <div
              key={a.assignmentId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
            >
              <div>
                <strong>{a.volunteerId?.name}</strong> → {a.requestRef?.category} at{' '}
                {a.requestRef?.approximateLocation}
              </div>
              <StatusBadge value={a.assignmentStatus} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
