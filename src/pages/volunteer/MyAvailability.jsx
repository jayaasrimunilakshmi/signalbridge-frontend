import React, { useState } from 'react';
import { CheckCircle2, Radio } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { volunteerService } from '../../services/volunteerService';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function MyAvailability() {
  const { user, setUser } = useAuth();
  const [availability, setAvailability] = useState(user?.volunteerAvailability || 'offline');
  const [serviceArea, setServiceArea] = useState(user?.serviceArea || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const updated = await volunteerService.updateAvailability({
        volunteerAvailability: availability,
        serviceArea: serviceArea.trim(),
      });
      if (updated) setUser(updated);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <ModuleContextBanner
        photoKey="policeUnit"
        badge="Duty Readiness"
        title="Keep Your On-Duty Status & Service Area Accurate"
        purpose="Set your current availability to Available, Busy, or Offline so coordinators and dispatch engines only alert active responders who can safely respond."
        tamilSummary="இது எதற்கு: நீங்கள் உதவிக்குத் தயாராக உள்ளீர்களா (Available / Busy / Offline) என்பதை ஒருங்கிணைப்பாளருக்குத் தெரிவிக்க."
      />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-sb-navy">
          <Radio className="h-6 w-6 text-sb-blue" /> My Field Availability
        </h1>
        <p className="mt-1 text-sm text-sb-muted">
          Coordinators use your live availability and service area when ranking dispatch matches.
        </p>

        {saved && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-sb-success" />
            <span>Availability updated and visible to coordinators.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase text-sb-muted">
              Current Readiness Status
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'available', label: 'Available', desc: 'Ready to receive new dispatches' },
                { id: 'busy', label: 'Busy', desc: 'Currently handling an active task' },
                { id: 'offline', label: 'Offline', desc: 'Not available for dispatch right now' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailability(opt.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    availability === opt.id
                      ? 'border-sb-blue bg-blue-50 ring-2 ring-sb-blue/25'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-bold text-sb-navy">{opt.label}</p>
                  <p className="mt-1 text-xs text-sb-muted">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-sb-muted">
              Primary Service Area / Zone
            </label>
            <input
              type="text"
              value={serviceArea}
              onChange={(e) => setServiceArea(e.target.value)}
              placeholder="e.g., Velachery / Ward 14 / Tambaram"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sb-blue px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Update Availability'}
          </button>
        </form>
      </div>
    </div>
  );
}
