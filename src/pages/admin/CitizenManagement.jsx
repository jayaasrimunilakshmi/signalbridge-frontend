import React, { useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function CitizenManagement() {
  const toast = useToast();
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listUsers({ role: 'citizen', limit: 50 });
      setCitizens(res?.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load citizen accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (citizen) => {
    const next = citizen.accountStatus === 'suspended' ? 'active' : 'suspended';
    try {
      await adminService.updateUserStatus(citizen.id, next);
      toast.success(`Account status updated to ${next}.`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update citizen status.');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="floodCyclone"
        badge="Community Directory"
        title="Monitor Citizen Account Access & Integrity"
        purpose="Inspect registered citizen accounts and apply temporary suspension controls only if misuse or spam compromises emergency coordination."
        tamilSummary="இது எதற்கு: பதிவு செய்யப்பட்ட குடிமக்கள் கணக்குகளைப் பார்வையிட்டு பாதுகாப்புக் கட்டுப்பாடுகளை நிர்வகிக்க."
      />
      <div>
        <h1 className="text-2xl font-extrabold text-sb-navy">Citizen Account Management</h1>
        <p className="text-sm text-sb-muted">
          Review registered citizen accounts and manage account access policies.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : citizens.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No registered citizens yet"
          description="Registered citizen accounts will appear here."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Phone</th>
                <th className="py-2 pr-3">Language</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {citizens.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-3 font-bold text-sb-navy">{c.name}</td>
                  <td className="py-2.5 pr-3">{c.email}</td>
                  <td className="py-2.5 pr-3">{c.phone || '—'}</td>
                  <td className="py-2.5 pr-3 uppercase">{c.preferredLanguage}</td>
                  <td className="py-2.5 pr-3 capitalize">{c.accountStatus}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        c.accountStatus === 'suspended'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {c.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
