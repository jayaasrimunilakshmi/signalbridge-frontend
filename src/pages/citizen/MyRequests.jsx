import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Edit3, PlusCircle, XCircle } from 'lucide-react';
import { requestService } from '../../services/requestService';
import { useLanguage } from '../../contexts/LanguageContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function MyRequests() {
  const { t } = useLanguage();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await requestService.list({
        ...(statusFilter ? { status: statusFilter } : {}),
        limit: 50,
      });
      setRequests(data?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to fetch requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!cancelTargetId) return;
    try {
      await requestService.cancel(cancelTargetId);
      toast.info('Emergency request cancelled.');
      setCancelTargetId('');
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to cancel request.';
      setError(msg);
      toast.error(msg);
      setCancelTargetId('');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await requestService.update(editing.requestId, {
        description: editing.description,
        approximateLocation: editing.approximateLocation,
      });
      setEditing(null);
      toast.success('Request details updated.');
      load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to update request.';
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="ambulanceStaging"
        badge="Live Incident Tracker"
        title="Track Responder Acceptance, Movement & Resolution"
        purpose="Monitor every submitted request from Pending to Assigned, In Progress, and Confirmed Resolved—or safely cancel/edit requests if needed."
        tamilSummary="இது எதற்கு: உங்கள் உதவி கோரிக்கையை எந்த மீட்புக் குழு ஏற்றது, உதவி வருகிறதா என்பதை உடனுக்குடன் அறியலாம்."
        highlights={['Live Assignment Updates', 'Edit Pending Requests', 'Safe Cancellation Confirm']}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">{t('citizen.myRequests')}</h1>
          <p className="text-sm text-sb-muted">
            Track real-time multi-responder delivery, edit pending details, or view relay history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Link
            to="/citizen/create"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white"
          >
            <PlusCircle className="h-4 w-4" /> New Request
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-3"
        >
          <h2 className="text-sm font-bold text-sb-navy">Edit Request {editing.requestId.slice(0, 8)}</h2>
          <textarea
            rows={3}
            required
            minLength={5}
            maxLength={1200}
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
          />
          <input
            type="text"
            required
            minLength={2}
            maxLength={200}
            value={editing.approximateLocation}
            onChange={(e) => setEditing({ ...editing, approximateLocation: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-sb-blue px-4 py-2 text-xs font-bold text-white">
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No submitted requests yet"
          description="Create an emergency request online or sync your offline requests to track them here."
          action={
            <Link
              to="/citizen/create"
              className="rounded-xl bg-sb-blue px-4 py-2.5 text-xs font-bold text-white"
            >
              Create Emergency Request
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const canModify = ['pending', 'verified'].includes(req.status);
            const canCancel = !['completed', 'cancelled', 'rejected'].includes(req.status);
            return (
              <div
                key={req.requestId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-sb-navy px-2.5 py-1 text-xs font-bold text-white">
                      {t(`categories.${req.category}`)}
                    </span>
                    <StatusBadge value={req.status} />
                    {req.incidentState && (
                      <StatusBadge value={req.incidentState} namespace="incidentStates" />
                    )}
                    <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                    {req.offlineOrigin && (
                      <StatusBadge
                        value={req.deliveryState || 'SYNCED_TO_SERVER'}
                        namespace="deliveryStates"
                      />
                    )}
                  </div>
                  <span className="text-xs text-sb-muted font-mono">
                    {req.requestId.slice(0, 8)}... • {new Date(req.createdAt).toLocaleString()}
                  </span>
                </div>

                <p className="mt-3 text-sm text-sb-text">{req.description}</p>
                <p className="mt-1 text-xs font-medium text-sb-muted">
                  Location: {req.approximateLocation}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <Link
                    to={`/citizen/requests/${req.requestId}`}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-sb-navy hover:bg-slate-200"
                  >
                    Live Tracking &amp; Relay Status
                  </Link>
                  {canModify && (
                    <button
                      type="button"
                      onClick={() => setEditing(req)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-sb-text hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTargetId(req.requestId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel SOS
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {cancelTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-sos-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-sb-obsidian/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-glass">
            <h2 id="cancel-sos-title" className="text-lg font-extrabold text-sb-navy">
              Confirm SOS Cancellation
            </h2>
            <p className="mt-2 text-sm text-sb-muted">
              Only cancel request <code className="font-mono font-bold">{cancelTargetId.slice(0, 8)}...</code>{' '}
              if you are now safe or duplicate assistance is no longer required. Responders will be
              notified immediately.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTargetId('')}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-sb-navy hover:bg-slate-50"
              >
                Keep Request Active
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Cancel SOS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
