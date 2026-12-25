import React from 'react';
import { AnimatedCounter } from '../animations/MotionPrimitives';

export function KpiCard({
  label,
  value = 0,
  loading = false,
  accentClass = 'text-sb-navy',
  sublabel = '',
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sb-muted">{label}</p>
      {loading ? (
        <div className="mt-2 h-8 w-16 animate-pulse rounded-lg bg-slate-200" />
      ) : (
        <p className={`mt-1.5 text-2xl font-extrabold sm:text-3xl ${accentClass}`}>
          <AnimatedCounter value={value} durationMs={700} />
        </p>
      )}
      {sublabel && <p className="mt-0.5 text-[11px] text-sb-muted">{sublabel}</p>}
    </div>
  );
}

export function CardListSkeleton({ count = 3, columns = 1 }) {
  const gridClass =
    columns === 3
      ? 'grid gap-4 md:grid-cols-2 lg:grid-cols-3'
      : columns === 2
      ? 'grid gap-4 md:grid-cols-2'
      : 'space-y-3';

  return (
    <div className={gridClass} aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-24 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
          </div>
          <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
