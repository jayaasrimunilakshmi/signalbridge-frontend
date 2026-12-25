import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

function BarGroup({ title, dataMap }) {
  const entries = Object.entries(dataMap || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <h2 className="text-base font-bold text-sb-navy">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-sb-muted">No records yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {entries.map(([key, count]) => (
            <div key={key}>
              <div className="flex justify-between text-xs font-semibold">
                <span className="capitalize text-sb-text">{key.replace('_', ' ')}</span>
                <span className="text-sb-navy">{count}</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-sb-blue"
                  style={{ width: `${Math.round((count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Analytics() {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    syncService.getAdminAnalytics().then(setData);
  }, []);

  const exportReport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signalbridge-analytics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics JSON report exported.');
  };

  if (!data) return <CardListSkeleton count={3} columns={3} />;

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="controlRoom"
        badge="Operational Reports"
        title="Inspect Live Category Breakdown, Urgency Load & Export Telemetry"
        purpose="Download JSON summaries for situation briefings and inspect live breakdowns by request category, severity, and completion count."
        tamilSummary="இது எதற்கு: அனைத்து அவசர கோரிக்கைகளின் வகை, நிலை மற்றும் அறிக்கைகளை பதிவிறக்கம் செய்ய."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">Analytics & Operational Reports</h1>
          <p className="text-sm text-sb-muted">Computed live from MongoDB collections.</p>
        </div>
        <button
          type="button"
          onClick={exportReport}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sb-navy px-4 py-2 text-xs font-bold text-white"
        >
          <Download className="h-4 w-4" /> Export JSON Report
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <BarGroup title="Requests by Status" dataMap={data.breakdowns?.byStatus} />
        <BarGroup title="Requests by Category" dataMap={data.breakdowns?.byCategory} />
        <BarGroup title="Requests by Urgency" dataMap={data.breakdowns?.byUrgency} />
      </div>
    </div>
  );
}
