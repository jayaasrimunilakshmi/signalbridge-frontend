import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  Cloud,
  FlaskConical,
  Radio,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { sha256Hex } from '../../utils/sha256';

const DEMO_NODES = [
  { id: 'SB-SIM-A1', label: 'Phone A', role: 'Citizen (Dead Zone)', channel: 'IndexedDB', online: false },
  { id: 'SB-SIM-B2', label: 'Phone B', role: 'Peer Carrier (BLE GATT)', channel: 'ble_gatt', online: false },
  { id: 'SB-SIM-C3', label: 'Phone C', role: 'Volunteer (Field Mesh)', channel: 'broadcast_channel', online: false },
  { id: 'SB-SIM-GW4', label: 'Gateway D', role: 'Shelter Gateway (Connected)', channel: 'shelter_gateway', online: true },
];

const PRESETS = [
  {
    label: 'Flood Rescue (EN)',
    category: 'rescue',
    description: '6 residents stranded on second floor rooftop by rising river water.',
    approximateLocation: 'Velachery Ward 14 School',
    responders: ['Rescue Team (Priority)', 'Verified Trained Volunteers', 'Police (Perimeter)', 'Ambulance (Medical Standby)'],
  },
  {
    label: 'Medical (TA)',
    category: 'medical',
    description: 'வேளச்சேரி பள்ளியில் முதியவருக்கு இன்சுலின் மற்றும் முதலுதவி தேவை.',
    approximateLocation: 'Velachery Main Road',
    responders: ['Ambulance / EMS (Priority)', 'Trained Medical Volunteers', 'Police (Escort)'],
  },
  {
    label: 'Public Safety (EN)',
    category: 'police',
    description: 'Downed power line blocking evacuation road; crowd traffic stalled.',
    approximateLocation: 'Adyar Bridge Approach',
    responders: ['Police Unit (Priority)', 'Disaster Rescue Crew'],
  },
];

const SIM_UUID = '7b4b84b2-4e8d-4d62-9e3c-1102a74e5501';

export default function InteractiveRelayDemo() {
  const prefersReducedMotion = useReducedMotion();
  const [category, setCategory] = useState('rescue');
  const [description, setDescription] = useState(PRESETS[0].description);
  const [location, setLocation] = useState(PRESETS[0].approximateLocation);
  const [hopIndex, setHopIndex] = useState(0);
  const [checksum, setChecksum] = useState('computing...');
  const [baseTimestamp] = useState(() => new Date().toISOString());

  const activeHops = useMemo(() => {
    const count = Math.min(4, hopIndex + 1);
    return DEMO_NODES.slice(0, count).map((node, idx) => ({
      d: node.id,
      c: node.channel,
      t: new Date(Date.parse(baseTimestamp) + idx * 45000).toISOString(),
    }));
  }, [hopIndex, baseTimestamp]);

  const simEnvelope = useMemo(() => {
    const deliveryState =
      hopIndex === 0
        ? 'WAITING_FOR_CONNECTION'
        : hopIndex < 3
        ? 'RELAYED_TO_DEVICE'
        : hopIndex === 3
        ? 'SYNCED_TO_SERVER'
        : 'RECEIVED_BY_RESPONDER';

    return {
      v: 2,
      incidentId: SIM_UUID,
      category,
      description: description.trim().length >= 5 ? description.trim() : 'Emergency SOS simulation sample',
      approximateLocation: location.trim().length >= 2 ? location.trim() : 'Simulated Zone 1',
      deliveryState,
      createdAt: baseTimestamp,
      hops: activeHops,
    };
  }, [category, description, location, baseTimestamp, activeHops, hopIndex]);

  useEffect(() => {
    let active = true;
    const canonical = `${simEnvelope.v}|${simEnvelope.incidentId}|${simEnvelope.category}|${simEnvelope.description}|${simEnvelope.approximateLocation}|${simEnvelope.createdAt}`;
    sha256Hex(canonical).then((hex) => {
      if (active) setChecksum(hex.slice(0, 24));
    });
    return () => {
      active = false;
    };
  }, [simEnvelope]);

  const matchedResponders = useMemo(() => {
    const presetMatch = PRESETS.find((p) => p.category === category);
    if (presetMatch) return presetMatch.responders;
    if (category === 'medical') return ['Ambulance / EMS (Priority)', 'Medical Volunteers'];
    return ['Verified Community Volunteers (Priority)', 'Disaster Rescue Standby'];
  }, [category]);

  const applyPreset = (preset) => {
    setCategory(preset.category);
    setDescription(preset.description);
    setLocation(preset.approximateLocation);
    setHopIndex(0);
  };

  const nextStep = () => {
    setHopIndex((prev) => Math.min(4, prev + 1));
  };

  const currentNode = DEMO_NODES[Math.min(3, hopIndex)];
  const isAcked = hopIndex >= 4;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
            <FlaskConical className="h-3.5 w-3.5 text-sb-amber" /> Interactive Simulation — No Real Emergency Dispatched
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold text-sb-navy">
            Simulate Store-and-Forward D2D &amp; Multi-Responder Routing
          </h2>
          <p className="mt-1 text-sm text-sb-muted">
            Test how a single offline SOS hops via BLE GATT / peer broadcast / shelter gateway and routes simultaneously to relevant responder units.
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
        {/* Left: Input + Node Chain */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-sb-muted">Scenario presets:</span>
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
                <option value="rescue">Flood / Water Rescue</option>
                <option value="medical">Medical / EMS</option>
                <option value="police">Police / Safety</option>
                <option value="water">Drinking Water</option>
                <option value="shelter">Shelter</option>
                <option value="food">Food</option>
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

          {/* 4-Node Store-and-Forward Chain */}
          <div className="rounded-2xl border border-slate-200 bg-sb-bg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-navy">
                Store-and-Forward Hop Simulation
              </span>
              <span className="text-xs font-semibold text-sb-blue">
                Hops recorded: {activeHops.length - 1}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {DEMO_NODES.map((node, idx) => {
                const reached = idx <= hopIndex;
                const current = idx === hopIndex && !isAcked;
                return (
                  <button
                    key={node.id}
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
                      {idx === 1 ? (
                        <Bluetooth className={`h-4 w-4 ${current ? 'text-sb-blue' : 'text-sb-muted'}`} />
                      ) : (
                        <Smartphone className={`h-4 w-4 ${current ? 'text-sb-blue' : 'text-sb-muted'}`} />
                      )}
                      {node.online ? (
                        <Wifi className="h-3.5 w-3.5 text-sb-success" />
                      ) : (
                        <WifiOff className="h-3.5 w-3.5 text-sb-amber" />
                      )}
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-sb-navy">{node.label}</p>
                    <p className="text-[11px] text-sb-muted">{node.role}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-sb-muted">
                {isAcked ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-sb-success">
                    <CheckCircle2 className="h-4 w-4" /> Responder ACK simulated — primary dispatch locked!
                  </span>
                ) : (
                  <span>
                    Currently stored on <strong>{currentNode.label}</strong> ({currentNode.id})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={nextStep}
                disabled={isAcked}
                className="inline-flex items-center gap-2 rounded-xl bg-sb-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sb-midnight disabled:opacity-50"
              >
                {hopIndex < 3 ? (
                  <>
                    <Radio className="h-4 w-4 text-sb-amber" />
                    Forward via {DEMO_NODES[hopIndex + 1].channel} to {DEMO_NODES[hopIndex + 1].label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : hopIndex === 3 ? (
                  <>
                    <Cloud className="h-4 w-4 text-sb-sky" />
                    Simulate Multi-Responder Dispatch ACK
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-sb-success" /> Responder ACK Simulated
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Multi-Responder Routing + Packet JSON */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-sb-midnight p-5 text-white lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
                Multi-Responder Routing Output
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> SHA-256 Verified
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {matchedResponders.map((unit) => (
                <div
                  key={unit}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-100">{unit}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      isAcked
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : hopIndex >= 3
                        ? 'bg-sky-500/25 text-sky-300'
                        : 'bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    {isAcked ? 'Acknowledged' : hopIndex >= 3 ? 'Notified' : 'Queued Offline'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              D2D Store-and-Forward Envelope (Zero PII)
            </p>
            <motion.pre
              key={hopIndex}
              initial={prefersReducedMotion ? false : { opacity: 0.7 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="mt-1.5 max-h-48 overflow-auto rounded-xl bg-black/40 p-3 font-mono text-[11px] text-sky-200"
            >
              {JSON.stringify({ ...simEnvelope, checksum }, null, 2)}
            </motion.pre>
          </div>
        </div>
      </div>
    </div>
  );
}
