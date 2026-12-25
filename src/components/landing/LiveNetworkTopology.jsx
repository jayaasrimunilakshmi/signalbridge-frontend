import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Wifi, WifiOff } from 'lucide-react';
import api from '../../services/api';
import { resourceService } from '../../services/resourceService';

function deterministicPoint(seedText, index) {
  let h = 2166136261 + index * 37;
  for (let i = 0; i < seedText.length; i += 1) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const angle = ((h >>> 0) % 360) * (Math.PI / 180);
  const radius = 120 + ((h >>> 8) % 68);
  return {
    x: 400 + Math.cos(angle) * radius * 1.45,
    y: 205 + Math.sin(angle) * radius * 0.72,
  };
}

export default function LiveNetworkTopology({ stats = null, statsError = false }) {
  const [health, setHealth] = useState(null);
  const [resources, setResources] = useState([]);
  const [volSummary, setVolSummary] = useState(null);
  const [selectedId, setSelectedId] = useState('core-api');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/health'),
      resourceService.listPublic({ limit: 8 }),
      resourceService.getPublicVolunteerSummary(),
    ]).then(([healthRes, resListRes, volRes]) => {
      if (!active) return;
      if (healthRes.status === 'fulfilled') setHealth(healthRes.value?.data || null);
      if (resListRes.status === 'fulfilled') {
        setResources(resListRes.value?.data?.items || []);
      }
      if (volRes.status === 'fulfilled') setVolSummary(volRes.value || null);
    });
    return () => {
      active = false;
    };
  }, []);

  const nodes = useMemo(() => {
    const apiOnline =
      Boolean(health && (health.status === 'healthy' || health.status === 'ok')) && !statsError;

    const base = [
      {
        id: 'core-api',
        kind: 'Control Gateway',
        label: 'Control Center API',
        status: apiOnline ? 'online' : 'offline',
        x: 400,
        y: 205,
        metric: health ? `${health.awsMode || 'local-fallback'}` : 'Offline / Reachable on sync',
        detail: apiOnline
          ? 'Express REST API, Socket.IO real-time dispatch & batch D2D synchronization operational.'
          : 'Client operating locally; pending requests buffer inside IndexedDB until signal returns.',
        route: '/admin',
        cta: 'Open Command Center',
      },
      {
        id: 'db-store',
        kind: 'Data Cluster',
        label: 'MongoDB SOS Ledger',
        status: stats ? 'online' : 'cached',
        x: 215,
        y: 120,
        metric: stats ? `${stats.totalRequests ?? 0} total requests` : 'Awaiting connection',
        detail: stats
          ? `${stats.completedRequests ?? 0} completed • ${stats.offlineSyncedRequests ?? 0} offline D2D synchronized.`
          : 'Live database metrics populate automatically once online.',
        route: '/citizen/requests',
        cta: 'Inspect Live Requests',
      },
      {
        id: 'volunteer-mesh',
        kind: 'Field Capacity',
        label: 'Verified Responders',
        status: (volSummary?.verifiedVolunteers ?? stats?.verifiedVolunteers ?? 0) > 0 ? 'online' : 'standby',
        x: 590,
        y: 118,
        metric: `${volSummary?.verifiedVolunteers ?? stats?.verifiedVolunteers ?? 0} verified volunteers`,
        detail: volSummary
          ? `${volSummary.currentlyAvailableVolunteers ?? 0} volunteers marked active for dispatch.`
          : 'Verified field personnel ready to receive zone assignments and relay scans.',
        route: '/volunteer',
        cta: 'Volunteer Console',
      },
      {
        id: 'd2d-edge',
        kind: 'Edge Protocol',
        label: 'D2D & Shelter Gateway',
        status: 'online',
        x: 235,
        y: 295,
        metric: 'SHA-256 v2 Store & Forward',
        detail: 'Zero-network IndexedDB, BroadcastChannel, Web BLE GATT & Shelter Gateway relay.',
        route: '/citizen/relay-network',
        cta: 'Open Relay Network',
      },
    ];

    const resourceNodes = resources.slice(0, 4).map((r, idx) => {
      const pt = deterministicPoint(r.approximateLocation || r.resourceId || `res-${idx}`, idx);
      return {
        id: `res-${r.resourceId}`,
        kind: `Verified ${r.category}`,
        label: r.title,
        status: r.availabilityStatus === 'depleted' ? 'standby' : 'online',
        x: pt.x,
        y: pt.y,
        metric: `${r.quantity} ${r.unit} • ${r.approximateLocation}`,
        detail: `Status: ${r.availabilityStatus}. Verified community relief resource available for allocation.`,
        route: '/resources',
        cta: 'View Resource Inventory',
      };
    });

    return [...base, ...resourceNodes];
  }, [health, stats, statsError, resources, volSummary]);

  const selected = nodes.find((n) => n.id === selectedId) || nodes[0];

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#050C1B] text-white shadow-glass">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Activity className="h-3.5 w-3.5" /> Real Data Telemetry Map
          </span>
          <h3 className="mt-1 text-xl font-extrabold sm:text-2xl">
            Live Communication Nodes & Sync Status
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Active Node
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Standby / Offline Queue
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Interactive Spatial Node Topology SVG */}
        <div className="relative h-[360px] bg-[#030814] lg:col-span-8 lg:h-[420px]">
          <svg
            viewBox="0 0 800 410"
            className="h-full w-full"
            role="img"
            aria-label="SignalBridge live network node topology map"
          >
            {/* Concentric Sector Rings */}
            <circle cx="400" cy="205" r="78" fill="none" stroke="rgba(56,189,248,0.16)" strokeDasharray="4 4" />
            <circle cx="400" cy="205" r="148" fill="none" stroke="rgba(56,189,248,0.12)" strokeDasharray="4 4" />
            <circle cx="400" cy="205" r="225" fill="none" stroke="rgba(148,163,184,0.08)" />
            <line x1="400" y1="0" x2="400" y2="410" stroke="rgba(255,255,255,0.04)" />
            <line x1="0" y1="205" x2="800" y2="205" stroke="rgba(255,255,255,0.04)" />

            {/* Connection Links to Control Gateway */}
            {nodes.slice(1).map((node) => (
              <line
                key={`link-${node.id}`}
                x1="400"
                y1="205"
                x2={node.x}
                y2={node.y}
                stroke={node.status === 'online' ? '#38BDF8' : '#F59E0B'}
                strokeOpacity={selectedId === node.id ? 0.85 : 0.32}
                strokeWidth={selectedId === node.id ? 2.2 : 1.3}
                strokeDasharray={node.status === 'online' ? undefined : '5 5'}
              />
            ))}

            {/* Clickable Nodes */}
            {nodes.map((node) => {
              const isSelected = node.id === selectedId;
              const isCenter = node.id === 'core-api';
              const fill =
                node.status === 'online'
                  ? '#22C55E'
                  : node.status === 'standby'
                  ? '#F59E0B'
                  : '#94A3B8';

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  aria-label={`Inspect node ${node.label}`}
                  className="cursor-pointer focus:outline-none"
                >
                  {isSelected && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isCenter ? 26 : 19}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                      strokeOpacity="0.85"
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isCenter ? 16 : 10}
                    fill="#0B1830"
                    stroke={fill}
                    strokeWidth="2.5"
                  />
                  <circle cx={node.x} cy={node.y} r={isCenter ? 5.5 : 3.5} fill={fill} />
                  <text
                    x={node.x}
                    y={node.y + (isCenter ? 32 : 24)}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '600'}
                  >
                    {node.label.length > 22 ? `${node.label.slice(0, 20)}…` : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Node Inspector Panel */}
        <div className="flex flex-col justify-between border-t border-white/10 bg-[#081329] p-6 lg:col-span-4 lg:border-l lg:border-t-0">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-sky-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                {selected.kind}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  selected.status === 'online'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {selected.status === 'online' ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
                {selected.status}
              </span>
            </div>

            <h4 className="mt-4 text-lg font-extrabold text-white">{selected.label}</h4>
            <p className="mt-1 text-sm font-semibold text-sky-300">{selected.metric}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{selected.detail}</p>

            {/* Quick Node Selector Buttons */}
            <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Inspect Network Layers ({nodes.length} Active)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {nodes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedId(n.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      n.id === selectedId
                        ? 'border-sky-400 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {n.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4">
            <Link
              to={selected.route}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sb-blue px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500"
            >
              <span>{selected.cta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
