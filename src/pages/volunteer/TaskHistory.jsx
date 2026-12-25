import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function TaskHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    syncService
      .listAssignments()
      .then((data) => {
        const items = (data?.items || []).filter((a) =>
          ['completed', 'declined', 'cancelled'].includes(a.assignmentStatus)
        );
        setHistory(items);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="volunteersSupplies"
        badge="Mission Archive"
        title="Review Completed, Escalated & Closed Field History"
        purpose="Keep an accurate personal operational log of every completed relief assignment, date, and area served."
        tamilSummary="இது எதற்கு: நீங்கள் இதுவரை முடித்த அல்லது பங்கேற்ற மீட்புப் பணிகளின் முழு வரலாற்றைப் பார்க்க."
      />
      <h1 className="text-2xl font-extrabold text-sb-navy">Volunteer Task History</h1>

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
      ) : history.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed tasks yet"
          description="Completed or declined task assignments will be archived here."
        />
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div key={item.assignmentId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-sb-navy">
                  {item.requestRef?.category || 'request'}
                </span>
                <StatusBadge value={item.assignmentStatus} />
              </div>
              <p className="mt-2 text-sm text-sb-text">{item.requestRef?.description}</p>
              <p className="mt-1 text-xs text-sb-muted">
                Location: {item.requestRef?.approximateLocation}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
