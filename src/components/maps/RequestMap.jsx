import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, WifiOff, AlertTriangle } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

function hashToPercent(text, seed = 1) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 14 + ((h >>> 0) % 72);
}

const URGENCY_COLOR = {
  critical: '#E11D48',
  high: '#F59E0B',
  medium: '#2563EB',
  low: '#16A34A',
  unreviewed: '#38BDF8',
};

export function RequestMap({ requests = [] }) {
  const prefersReducedMotion = useReducedMotion();
  const [selected, setSelected] = useState(null);

  const markers = useMemo(() => {
    return requests.map((req) => {
      const hasCoords =
        req.coordinates &&
        typeof req.coordinates.lat === 'number' &&
        typeof req.coordinates.lng === 'number';
      // Map lat/lng or deterministic zone hash to 14%..86% viewport grid
      const x = hasCoords
        ? Math.min(88, Math.max(12, ((req.coordinates.lng + 180) / 360) * 100))
        : hashToPercent(req.approximateLocation || req.requestId, 17);
      const y = hasCoords
        ? Math.min(85, Math.max(15, 100 - ((req.coordinates.lat + 90) / 180) * 100))
        : hashToPercent(req.approximateLocation || req.requestId, 53);

      return {
        ...req,
        x,
        y,
        color: URGENCY_COLOR[req.verifiedUrgency] || URGENCY_COLOR.unreviewed,
      };
    });
  }, [requests]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-sb-navy">Interactive Emergency Zone Map</h3>
          <p className="text-xs text-sb-muted">
            Offline-resilient sector radar plotting approximate locations by urgency (click a marker to inspect).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {Object.entries(URGENCY_COLOR).map(([level, color]) => (
            <span key={level} className="inline-flex items-center gap-1 capitalize text-sb-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
              {level}
            </span>
          ))}
        </div>
      </div>

      <div className="relative h-80 w-full overflow-hidden rounded-xl border border-slate-800 bg-sb-midnight hero-grid-bg">
        {/* Sector Concentric Rings */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 800 320" preserveAspectRatio="none">
          <circle cx="400" cy="160" r="65" fill="none" stroke="rgba(56,189,248,0.18)" strokeDasharray="4 4" />
          <circle cx="400" cy="160" r="130" fill="none" stroke="rgba(56,189,248,0.14)" strokeDasharray="4 4" />
          <circle cx="400" cy="160" r="205" fill="none" stroke="rgba(56,189,248,0.10)" />
          <line x1="400" y1="0" x2="400" y2="320" stroke="rgba(255,255,255,0.06)" />
          <line x1="0" y1="160" x2="800" y2="160" stroke="rgba(255,255,255,0.06)" />
        </svg>

        {markers.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No active geographic requests recorded yet.
          </div>
        ) : (
          markers.map((marker) => (
            <button
              key={marker.requestId}
              type="button"
              onClick={() => setSelected(marker)}
              style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
              aria-label={`Inspect request at ${marker.approximateLocation}`}
            >
              {!prefersReducedMotion && (
                <motion.span
                  animate={{ scale: [1, 1.8, 1], opacity: [0.65, 0, 0.65] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ backgroundColor: marker.color }}
                  className="absolute inset-0 rounded-full"
                />
              )}
              <span
                style={{ backgroundColor: marker.color }}
                className="relative flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-md transition group-hover:scale-125"
              />
            </button>
          ))
        )}

        {selected && (
          <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/15 bg-sb-navy/95 p-3.5 text-white shadow-xl backdrop-blur-md sm:left-auto sm:w-96">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold text-sb-sky">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" title={selected.approximateLocation}>
                  {selected.approximateLocation}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="shrink-0 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded bg-white/10 px-2 py-0.5 text-xs capitalize">{selected.category}</span>
              <StatusBadge value={selected.status} />
              <StatusBadge value={selected.verifiedUrgency || 'unreviewed'} namespace="urgency" />
              {selected.offlineOrigin && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-300">
                  <WifiOff className="h-3 w-3" /> D2D/Offline
                </span>
              )}
            </div>
            <p className="mt-2 text-[11px] font-mono text-slate-300">ID: {selected.requestId}</p>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-sb-muted">
        <AlertTriangle className="h-3.5 w-3.5 text-sb-amber" />
        <span>
          Exact residential addresses and citizen PII are intentionally omitted from map markers for privacy protection.
        </span>
      </div>
    </div>
  );
}
