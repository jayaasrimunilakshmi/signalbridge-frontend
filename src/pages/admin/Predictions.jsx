import React, { useEffect, useState } from 'react';
import { AlertTriangle, Info, MapPin, RefreshCw, TrendingUp } from 'lucide-react';
import { syncService } from '../../services/syncService';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function Predictions() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    syncService
      .getPredictions()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <CardListSkeleton count={4} columns={2} />;

  const win = data?.dataWindow || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200">
            <TrendingUp className="h-3.5 w-3.5" /> Statistical Resource Demand Forecasting
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">Predictive Resource Management</h1>
          <p className="mt-1 text-xs text-slate-300">
            Analyzed window: {win.daysAnalyzed || 30} days • Sample size: {win.sampleSize ?? 0} request(s)
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          <RefreshCw className="h-4 w-4" /> Refresh Forecast
        </button>
      </div>

      {/* Transparent Limitations Notice */}
      <ModuleContextBanner
        photoKey="controlRoom"
        badge="Demand Forecast"
        title="Anticipate Upcoming Food, Water, Medical & Shelter Pressure"
        purpose="Uses historical incident velocity over the recent window to estimate likely category demand so warehouses can pre-position supplies."
        tamilSummary="இது எதற்கு: அடுத்த சில நாட்களில் எந்தப் பகுதியில் என்ன நிவாரணப் பொருட்கள் அதிகம் தேவைப்படும் என்பதை முன்னறிய."
      />
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sb-blue" />
        <span>
          <strong>Methodology & Limitations:</strong> {data?.limitations}
        </span>
      </div>

      {/* Coordinator Recommendations */}
      {data?.recommendations?.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-sb-amber" /> Forecasting Advisories
          </h2>
          <ul className="list-disc pl-5 text-xs text-amber-950 space-y-1">
            {data.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Category Demand Trends */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">Category Demand & 7-Day Estimate</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-sb-muted">
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">30d Total</th>
                <th className="py-2 pr-3">Last 7d</th>
                <th className="py-2 pr-3">WoW Change</th>
                <th className="py-2 pr-3">Est. Next 7d</th>
                <th className="py-2 pr-3">Verified Stock</th>
                <th className="py-2">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.categoryTrends || []).map((row) => (
                <tr key={row.category}>
                  <td className="py-2.5 pr-3 font-bold uppercase text-sb-navy">{row.category}</td>
                  <td className="py-2.5 pr-3">{row.total30d}</td>
                  <td className="py-2.5 pr-3 font-semibold">{row.recent7d}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={
                        row.growthPct > 0
                          ? 'font-bold text-sb-amber'
                          : 'text-sb-muted'
                      }
                    >
                      {row.growthPct > 0 ? `+${row.growthPct}%` : `${row.growthPct}%`}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-sb-blue">{row.estimatedNext7d} reqs</td>
                  <td className="py-2.5 pr-3">{row.verifiedStockUnits} units</td>
                  <td className="py-2.5">
                    {row.projectedShortage ? (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-800">
                        Shortage Risk
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                        Nominal
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Area Hotspots */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="text-base font-bold text-sb-navy">Area-Wise Rising Demand Hotspots (7 Days)</h2>
        {!data?.areaHotspots?.length ? (
          <p className="mt-3 text-sm text-sb-muted">Not enough recent request records to rank hotspots yet.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.areaHotspots.map((spot) => (
              <div key={spot.area} className="rounded-xl border border-slate-200 bg-sb-bg p-4 text-xs">
                <p className="flex items-center gap-1.5 font-bold text-sb-navy">
                  <MapPin className="h-3.5 w-3.5 text-sb-blue" /> {spot.area}
                </p>
                <p className="mt-1 text-sb-text">
                  <strong>{spot.recentRequests7d}</strong> request(s) • Top need:{' '}
                  <span className="uppercase font-bold text-sb-blue">{spot.topCategory}</span>
                </p>
                <p className="mt-1 text-sb-muted">{spot.recommendation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
