import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Users, UserX } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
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
      toast.success(`Responder verification updated to ${volunteerStatus}.`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update responder status.');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="volunteersSupplies"
        badge="Credential Gate"
        title="Verify Volunteers, Police, Ambulance & Rescue Credentials"
        purpose="Check badge IDs and safety certifications before verifying responders. Only verified teams receive automatic incident locks and emergency dispatches."
        tamilSummary="இது எதற்கு: தன்னார்வலர்கள், காவல், ஆம்புலன்ஸ் மற்றும் மீட்புக் குழுவினரின் சான்றுகளைச் சரிபார்த்து அனுமதிக்க."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Multi-Responder Verification &amp; Credentials</h1>
        <p className="text-sm text-sb-muted">
          Only coordinator-verified volunteers, police, ambulance, and rescue personnel receive operational dispatch locks or notifications.
        </p>
      </div>

      {loading ? (
        <CardListSkeleton count={3} />
      ) : volunteers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No responders registered yet"
          description="Registered volunteer, police, ambulance, and rescue accounts will appear here for verification."
        />
      ) : (
        <div className="space-y-3">
          {volunteers.map((vol) => {
            const verStatus = vol.responderVerificationStatus || vol.volunteerStatus;
            return (
              <div
                key={vol.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-sb-navy">{vol.name}</h2>
                    <span className="rounded bg-sb-navy px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      {vol.role || 'volunteer'}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        verStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : verStatus === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {verStatus}
                    </span>
                  </div>
                  <p className="text-xs text-sb-muted">
                    {vol.email} • Area: {vol.serviceArea || 'Unspecified'} • Availability:{' '}
                    <strong>{vol.volunteerAvailability}</strong>
                    {vol.department ? ` • Dept: ${vol.department}` : ''}
                    {vol.badgeReference ? ` • Badge: ${vol.badgeReference}` : ''}
                  </p>
                  {(vol.trainingCertifications?.length > 0 || vol.volunteerSkills?.length > 0) && (
                    <p className="mt-1 text-[11px] text-sb-blue font-medium">
                      Certifications / Skills:{' '}
                      {[...(vol.trainingCertifications || []), ...(vol.volunteerSkills || [])]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerify(vol.id, 'verified')}
                    className="inline-flex items-center gap-1 rounded-xl bg-sb-success px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Verify Responder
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
            );
          })}
        </div>
      )}
    </div>
  );
}
