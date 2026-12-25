import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { requestService } from '../../services/requestService';
import { useAuth } from '../../contexts/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function AssignedRequests() {
  const { user } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncService.listAssignments();
      setTasks(data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load assigned requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (assignmentId, assignmentStatus) => {
    setError('');
    try {
      await syncService.updateAssignmentStatus(assignmentId, { assignmentStatus });
      toast.success(`Task marked ${assignmentStatus.replace(/_/g, ' ')}.`);
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to update task status.';
      setError(msg);
      toast.error(msg);
    }
  };

  const requestBackup = async (requestId) => {
    try {
      await requestService.escalateIncident(requestId, {
        reason: `Backup assistance requested by ${user?.role} responder (${user?.name})`,
      });
      toast.warning('Backup escalation broadcast to other eligible responders.');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to request backup.');
    }
  };

  const confirmResolved = async (requestId) => {
    try {
      await requestService.confirmResolved(
        requestId,
        `Confirmed resolved by ${user?.role} (${user?.name})`
      );
      toast.success('Incident completion confirmed.');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to confirm completion.');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="ambulanceStaging"
        badge="Active Field Missions"
        title="Manage Accepted Emergencies from Dispatch to Confirmed Completion"
        purpose="Accept incoming tasks, mark assistance In Progress, request Backup if overwhelmed, flag Unable to Continue for immediate escalation, and confirm only once resolved."
        tamilSummary="இது எதற்கு: நீங்கள் ஏற்ற பணிகளின் நிலையைப் புதுப்பிக்க, கூடுதல் உதவி கோர, அல்லது பணி முடிந்ததை உறுதிப்படுத்த."
        highlights={['Request Backup Anytime', 'Auto-Escalation Safety Net', 'Explicit Final Confirmation']}
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Assigned Emergency Tasks</h1>
        <p className="text-sm text-sb-muted">Accept, decline, and update progress on coordinator-assigned requests.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No tasks assigned"
          description="Once verified by a coordinator, assigned community assistance tasks will appear here."
        />
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => {
            const req = task.requestRef || {};
            const reqId = req.requestId || task.requestId;
            const verified =
              user?.responderVerificationStatus === 'verified' ||
              user?.volunteerStatus === 'verified';
            return (
              <div
                key={task.assignmentId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-sb-navy px-2.5 py-1 text-xs font-bold uppercase text-white">
                      {req.category || 'assistance'}
                    </span>
                    <StatusBadge value={task.assignmentStatus} />
                    {task.assignmentType === 'backup' && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                        Backup Unit
                      </span>
                    )}
                    {req.verifiedUrgency && (
                      <StatusBadge value={req.verifiedUrgency} namespace="urgency" />
                    )}
                  </div>
                  <span className="font-mono text-xs text-sb-muted">
                    Assigned {new Date(task.assignedAt).toLocaleString()}
                  </span>
                </div>

                {task.assignmentStatus === 'unconfirmed' && (
                  <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                    Connectivity dropped after assignment — status marked unconfirmed rather than completed or abandoned. Re-accept or start assistance if active.
                  </p>
                )}

                <p className="mt-3 text-sm text-sb-text">{req.description}</p>
                <p className="mt-1 text-xs font-medium text-sb-muted">
                  Location: {req.approximateLocation}
                </p>
                {task.notes && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-sb-muted">
                    Coordinator Notes: {task.notes}
                  </p>
                )}

                {verified && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {['assigned', 'acknowledged', 'unconfirmed'].includes(task.assignmentStatus) && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateStatus(task.assignmentId, 'accepted')}
                          className="rounded-lg bg-sb-blue px-3.5 py-1.5 text-xs font-bold text-white"
                        >
                          Accept Task
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(task.assignmentId, 'declined')}
                          className="rounded-lg border border-rose-200 px-3.5 py-1.5 text-xs font-bold text-rose-700"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {task.assignmentStatus === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(task.assignmentId, 'in_progress')}
                        className="rounded-lg bg-sb-amber px-3.5 py-1.5 text-xs font-bold text-sb-navy"
                      >
                        Start Assistance
                      </button>
                    )}
                    {['accepted', 'in_progress', 'unconfirmed'].includes(task.assignmentStatus) && (
                      <>
                        {reqId && (
                          <>
                            <button
                              type="button"
                              onClick={() => confirmResolved(reqId)}
                              className="rounded-lg bg-sb-success px-3.5 py-1.5 text-xs font-bold text-white"
                            >
                              Confirm Resolved
                            </button>
                            <button
                              type="button"
                              onClick={() => requestBackup(reqId)}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950"
                            >
                              Request Backup
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => updateStatus(task.assignmentId, 'unable_to_continue')}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
                        >
                          Unable to Continue (Escalate)
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
