import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, PackageCheck, RefreshCw } from 'lucide-react';
import { resourceService } from '../../services/resourceService';
import { StatusBadge } from '../../components/common/StatusBadge';

export default function ResourceIntelligence() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    resourceService
      .getIntelligence()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />;

  const summary = data?.inventorySummary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
            <PackageCheck className="h-3.5 w-3.5" /> Smart Resource Matching Engine
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">Resource Availability & Matching</h1>
          <p className="mt-1 text-sm text-slate-300">
            Matches open requests with verified inventory by category, quantity, and area proximity.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Inventory Health Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Available Resources</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-success">{summary.availableCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Low-Stock Resources</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-amber">{summary.lowStockCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Unavailable / Depleted</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-red">{summary.unavailableCount ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase text-sb-muted">Open Demand Requests</p>
          <p className="mt-1 text-3xl font-extrabold text-sb-blue">{summary.openDemandCount ?? 0}</p>
        </div>
      </div>

      {/* Area Shortages */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
          <AlertTriangle className="h-5 w-5 text-sb-amber" /> Area-Wise Resource Shortages
        </h2>
        {!data?.areaShortages?.length ? (
          <p className="mt-3 text-sm text-sb-success flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> No acute area shortages detected for current open demand.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.areaShortages.map((s, idx) => (
              <div key={idx} className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-950">
                  <span className="uppercase">{s.category}</span>
                  <span>{s.requestCount} Open Request(s)</span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-amber-900">
                  <MapPin className="h-3.5 w-3.5" /> {s.area}
                </p>
                <p className="mt-1 font-semibold text-rose-700">
                  Local verified stock: {s.localVerifiedUnits} units
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Request-to-Resource Recommendations */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">Recommended Resource Matches</h2>
        <div className="mt-4 space-y-4">
          {!data?.requestMatches?.length ? (
            <p className="text-sm text-sb-muted">No open requests awaiting resource matching.</p>
          ) : (
            data.requestMatches.map((match) => (
              <div key={match.requestId} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-sb-navy px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                      {match.category}
                    </span>
                    <StatusBadge value={match.status} />
                    <span className="text-xs font-semibold text-sb-muted">
                      {match.approximateLocation}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-sb-muted">
                    {match.requestId.slice(0, 8)}...
                  </span>
                </div>

                {match.recommendations.length === 0 ? (
                  <p className="mt-2 text-xs text-rose-700">
                    No matching verified {match.category} stock available right now.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {match.recommendations.map((rec) => (
                      <div
                        key={rec.resource.resourceId}
                        className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-sb-navy">
                          <span>{rec.resource.title}</span>
                          <span className="text-sb-success">Score {rec.score}</span>
                        </div>
                        <p className="mt-1 text-sb-text">
                          {rec.resource.quantity} {rec.resource.unit} • {rec.resource.approximateLocation}
                        </p>
                        <p className="mt-1 text-[11px] text-sb-muted">
                          {rec.reasons.join(' • ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
