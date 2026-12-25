import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  FlaskConical,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { generateQrDataUrl } from '../../offline/qrService';

const DEMO_PHONES = [
  { id: 'SB-SIM-A1', label: 'Phone A', role: 'Offline Citizen (Dead Zone)', online: false },
  { id: 'SB-SIM-B2', label: 'Phone B', role: 'Neighbor Carrier (Offline)', online: false },
  { id: 'SB-SIM-C3', label: 'Phone C', role: 'Field Volunteer (Offline)', online: false },
  { id: 'SB-SIM-D4', label: 'Phone D', role: 'Connected Edge Device', online: true },
];

const PRESETS = [
  {
    label: 'Water (EN)',
    category: 'water',
    description: '8 residents stranded on 2nd floor need clean drinking water.',
    approximateLocation: 'Velachery Ward 14 School',
  },
  {
    label: 'Medical (TA)',
    category: 'medical',
    description: 'வேளச்சேரி பள்ளியில் முதியவருக்கு இன்சுலின் மற்றும் முதலுதவி தேவை.',
    approximateLocation: 'Velachery Main Road',
  },
  {
    label: 'Shelter (EN)',
    category: 'shelter',
    description: 'Roof damaged by floodwater; 5 children need dry shelter.',
    approximateLocation: 'Adyar Riverbank Block C',
  },
];

const SIM_UUID = '7b4b84b2-4e8d-4d62-9e3c-1102a74e5501';

export default function InteractiveRelayDemo() {
  const prefersReducedMotion = useReducedMotion();
  const [category, setCategory] = useState('water');
  const [description, setDescription] = useState(PRESETS[0].description);
  const [location, setLocation] = useState(PRESETS[0].approximateLocation);
  const [hopIndex, setHopIndex] = useState(0); // 0..3 phones, 4 = synced to cloud simulation
  const [qrResult, setQrResult] = useState(null);
  const [baseTimestamp] = useState(() => new Date().toISOString());

  const activeHops = useMemo(() => {
    const count = Math.min(4, hopIndex + 1);
    return DEMO_PHONES.slice(0, count).map((phone, idx) => ({
      d: phone.id,
      t: new Date(Date.parse(baseTimestamp) + idx * 45000).toISOString(),
    }));
  }, [hopIndex, baseTimestamp]);

  const simRequest = useMemo(
    () => ({
      requestId: SIM_UUID,
      category,
      description: description.trim().length >= 5 ? description.trim() : 'Emergency SOS simulation sample',
      approximateLocation: location.trim().length >= 2 ? location.trim() : 'Simulated Zone 1',
      offlineCreatedAt: baseTimestamp,
      qrPayloadVersion: 2,
      hops: activeHops,
    }),
    [category, description, location, baseTimestamp, activeHops]
  );

  useEffect(() => {
    let active = true;
    generateQrDataUrl(simRequest)
      .then((res) => {
        if (active) setQrResult(res);
      })
      .catch(() => {
        if (active) setQrResult(null);
      });
    return () => {
      active = false;
    };
  }, [simRequest]);

  const applyPreset = (preset) => {
    setCategory(preset.category);
    setDescription(preset.description);
    setLocation(preset.approximateLocation);
    setHopIndex(0);
  };

  const nextStep = () => {
    setHopIndex((prev) => Math.min(4, prev + 1));
  };

  const currentPhone = DEMO_PHONES[Math.min(3, hopIndex)];
  const isSynced = hopIndex >= 4;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
            <FlaskConical className="h-3.5 w-3.5 text-sb-amber" /> Interactive Simulation — No Real Request Created
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold text-sb-navy">
            Try the Multi-Hop QR Relay Simulator
          </h2>
          <p className="mt-1 text-sm text-sb-muted">
            Type an SOS message, inspect the live SHA-256 v2 QR code, and tap to hop it from Phone A through Phone D.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setHopIndex(0)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-sb-navy hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Simulation
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: SOS Input + Phone Hop Stepper */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-sb-muted">Quick presets:</span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-lg border border-slate-200 bg-sb-bg px-2.5 py-1 text-xs font-semibold text-sb-navy hover:border-sb-blue hover:bg-blue-50"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-sb-navy">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="water">Water</option>
                <option value="medical">Medical</option>
                <option value="food">Food</option>
                <option value="shelter">Shelter</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-sb-navy">Approximate Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={120}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-sb-navy">Simulated SOS Message</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={280}
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          {/* 4-Phone Relay Hop Chain */}
          <div className="rounded-2xl border border-slate-200 bg-sb-bg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-navy">
                Relay Hop Chain (Tap a Phone or Advance Step)
              </span>
              <span className="text-xs font-semibold text-sb-blue">
                Hops recorded: {activeHops.length - 1}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {DEMO_PHONES.map((phone, idx) => {
                const reached = idx <= hopIndex;
                const current = idx === hopIndex && !isSynced;
                return (
                  <button
                    key={phone.id}
                    type="button"
                    onClick={() => setHopIndex(idx)}
                    className={`relative rounded-xl border p-3 text-left transition ${
                      current
                        ? 'border-sb-blue bg-blue-50 ring-2 ring-sb-blue/25'
                        : reached
                        ? 'border-emerald-300 bg-emerald-50'
                        : 'border-slate-200 bg-white opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Smartphone
                        className={`h-4 w-4 ${
                          current ? 'text-sb-blue' : reached ? 'text-sb-success' : 'text-slate-400'
                        }`}
                      />
                      {phone.online ? (
                        <Wifi className="h-3.5 w-3.5 text-sb-success" />
                      ) : (
                        <WifiOff className="h-3.5 w-3.5 text-sb-amber" />
                      )}
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-sb-navy">{phone.label}</p>
                    <p className="text-[11px] text-sb-muted">{phone.role}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-sb-muted">
                {isSynced ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-sb-success">
                    <CheckCircle2 className="h-4 w-4" /> Simulated upload complete — queued for coordinator review!
                  </span>
                ) : (
                  <span>
                    Currently on <strong>{currentPhone.label}</strong> ({currentPhone.id})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={nextStep}
                disabled={isSynced}
                className="inline-flex items-center gap-2 rounded-xl bg-sb-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sb-midnight disabled:opacity-50"
              >
                {hopIndex < 3 ? (
                  <>
                    <QrCode className="h-4 w-4 text-sb-amber" />
                    Hop QR to {DEMO_PHONES[hopIndex + 1].label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : hopIndex === 3 ? (
                  <>
                    <Cloud className="h-4 w-4 text-sb-sky" />
                    Simulate Cloud Sync
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-sb-success" /> Simulation Synced
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Generated QR Code + Checksummed Payload */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-sb-midnight p-5 text-white lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
                Live v2 QR Code Output
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> SHA-256 Checksum
              </span>
            </div>

            <div className="mt-4 flex justify-center">
              {qrResult?.dataUrl ? (
                <motion.div
                  key={hopIndex}
                  initial={prefersReducedMotion ? false : { scale: 0.94, opacity: 0.7 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl bg-white p-3 shadow-lg"
                >
                  <img
                    src={qrResult.dataUrl}
                    alt={`Simulated SignalBridge QR payload at hop ${hopIndex + 1}`}
                    className="h-44 w-44"
                  />
                </motion.div>
              ) : (
                <div className="h-48 w-48 animate-pulse rounded-2xl bg-white/10" />
              )}
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Encoded Compact Payload (Zero PII)
            </p>
            <pre className="mt-1.5 max-h-36 overflow-auto rounded-xl bg-black/40 p-3 font-mono text-[11px] text-sky-200">
              {qrResult ? JSON.stringify(qrResult.payload, null, 2) : 'Generating...'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
