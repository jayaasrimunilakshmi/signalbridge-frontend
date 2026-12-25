import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Users, UserX } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { useToast } from '../../contexts/ToastContext';

export default function VolunteerManagement() {
  const toast = useToast();
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncService.listVolunteers();
      setVolunteers(data?.items || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to load volunteers.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (id, volunteerStatus) => {
    try {
      await syncService.verifyVolunteer(id, volunteerStatus);
      toast.success(`Volunteer status updated to ${volunteerStatus}.`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update volunteer status.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Volunteer Verification & Management</h1>
        <p className="text-sm text-sb-muted">
          Only coordinator-verified volunteers can accept official tasks or register resources.
        </p>
      </div>

      {loading ? (
        <CardListSkeleton count={3} />
      ) : volunteers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No volunteers registered yet"
          description="Registered volunteer accounts will appear here for verification."
        />
      ) : (
        <div className="space-y-3">
          {volunteers.map((vol) => (
            <div
              key={vol.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-sb-navy">{vol.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                      vol.volunteerStatus === 'verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : vol.volunteerStatus === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {vol.volunteerStatus}
                  </span>
                </div>
                <p className="text-xs text-sb-muted">
                  {vol.email} • Area: {vol.serviceArea || 'Unspecified'} • Availability:{' '}
                  <strong>{vol.volunteerAvailability}</strong>
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleVerify(vol.id, 'verified')}
                  className="inline-flex items-center gap-1 rounded-xl bg-sb-success px-3.5 py-2 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Verify Volunteer
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(vol.id, 'rejected')}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700"
                >
                  <UserX className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
