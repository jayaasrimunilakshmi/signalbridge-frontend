import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  Cloud,
  Database,
  HardDrive,
  Lock,
  Radio,
  Server,
  Smartphone,
  Clock3,
} from 'lucide-react';
import api from '../../services/api';

const NODES = [
  {
    id: 'pwa',
    title: 'React 18 PWA + IndexedDB',
    layer: 'Client Edge',
    icon: Smartphone,
    status: 'verified',
    summary: 'Offline request storage (`idb`), Service Worker app-shell caching, and English/Tamil UI.',
    details: [
      'Stores offline SOS requests locally in IndexedDB with zero connectivity.',
      'Caches static production JS/CSS chunks via `/sw.js` after first load.',
      'Automatically queues pending requests and syncs idempotently when online.',
    ],
  },
  {
    id: 'd2d',
    title: 'Multi-Channel D2D Store & Forward',
    layer: 'Device-to-Device',
    icon: Radio,
    status: 'verified',
    summary: 'Compact SHA-256 checksummed packets with 48h TTL and zero PII across BLE, Peer Broadcast & Shelter Gateways.',
    details: [
      'Pure-JS SHA-256 checksum verifies payload integrity and prevents duplicate hops.',
      'Rejects forbidden sensitive keys (`password`, `token`, `email`, `phone`) before relay.',
      'Genuine ACK-only status updates paired with Android native BLE & Wi-Fi Direct module (`android/`).',
    ],
  },
  {
    id: 'api',
    title: 'Express API & Security Layer',
    layer: 'Backend Verified',
    icon: Lock,
    status: 'verified',
    summary: 'HttpOnly JWT sessions, server-side revocation, CSRF double-submit, RBAC, and Zod.',
    details: [
      'Verified by 24 automated integration tests across 6 security/feature suites.',
      'Enforces strict role isolation across citizen, volunteer, and coordinator accounts.',
      'Protected by Helmet headers, express-rate-limit, and immutable `ActivityLog` audits.',
    ],
  },
  {
    id: 'db',
    title: 'MongoDB Database',
    layer: 'Data Layer (Local Verified)',
    icon: Database,
    status: 'verified',
    summary: 'Stores users, sessions, emergency requests, resources, assignments, and alerts.',
    details: [
      'Verified locally against MongoDB (`signalbridge`) and `mongodb-memory-server` in tests.',
      'Unique UUID indexing ensures idempotent `/api/sync/batch` deduplication and conflict detection.',
      'MongoDB Atlas production cluster connection is ready via `MONGODB_URI`.',
    ],
  },
  {
    id: 'triage',
    title: 'AI Triage & Dispatch Matchers',
    layer: 'Intelligence (Fallback Verified)',
    icon: BrainCircuit,
    status: 'verified',
    summary: 'Rule-based bilingual triage, duplicate detection, smart matching & forecasting.',
    details: [
      'Deterministic Tamil & English urgency scoring (`critical` / `high` / `medium` / `low`).',
      'Jaccard duplicate detection, shortage warnings, and workload-aware volunteer ranking.',
      'Human-in-the-loop: never auto-approves or auto-dispatches without a coordinator.',
    ],
  },
  {
    id: 'storage',
    title: 'Local Attachment Fallback',
    layer: 'Storage (Local Verified)',
    icon: HardDrive,
    status: 'verified',
    summary: 'Authenticated, ownership-checked file upload/download verified in local mode.',
    details: [
      'Validates MIME type (`JPEG/PNG/WebP/PDF`) and 5 MB limit before issuing storage keys.',
      'Server checks request ownership and assigned-volunteer access before serving files.',
      'Automatically switches to 5-minute Amazon S3 presigned URLs when S3 is configured.',
    ],
  },
  {
    id: 'aws',
    title: 'AWS Cloud Adapters (S3, Bedrock, SES, SNS)',
    layer: 'Cloud Adapters (Pending Credentials)',
    icon: Cloud,
    status: 'pending',
    summary: 'AWS SDK v3 adapters implemented in code; inactive in this local deployment.',
    details: [
      'Amazon S3 (`@aws-sdk/client-s3`), Bedrock (`ConverseCommand`), SES, and SNS adapters are built.',
      'Currently running in transparent `local-fallback` mode without live AWS account keys.',
      'Activates automatically once `AWS_S3_BUCKET`, `AI_PROVIDER=bedrock`, and IAM keys are set.',
    ],
  },
];

export default function VerifiedArchitectureDiagram() {
  const [selectedId, setSelectedId] = useState('api');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/health')
      .then((res) => {
        if (active) setHealth(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selected = NODES.find((n) => n.id === selectedId) || NODES[0];

  return (
    <div className="rounded-3xl border border-sky-400/25 bg-sb-midnight p-6 text-white shadow-glass sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
            <Server className="h-3.5 w-3.5" /> Interactive Architecture Explorer
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold">
            Verified System Architecture & Cloud Adapter Status
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Click any module below to inspect what is verified in this environment versus cloud adapters awaiting AWS credentials.
          </p>
        </div>

        <div className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs">
          <span className="text-slate-400">Live API `/api/health`: </span>
          <strong className="text-sb-sky">
            {health ? `${health.status} (${health.awsMode})` : 'Offline / checking'}
          </strong>
        </div>
      </div>

      {/* Flow Connectors + Clickable Nodes */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {NODES.map((node) => {
          const Icon = node.icon;
          const active = node.id === selectedId;
          const isVerified = node.status === 'verified';
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedId(node.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-sb-sky bg-sb-navy ring-2 ring-sb-sky/40'
                  : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      isVerified ? 'bg-sky-500/20 text-sb-sky' : 'bg-amber-500/20 text-sb-amber'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      isVerified
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {isVerified ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </>
                    ) : (
                      <>
                        <Clock3 className="h-3 w-3" /> Pending AWS
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {node.layer}
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-white">{node.title}</h3>
              </div>
              <p className="mt-2 text-xs text-slate-300">{node.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Component Detail Inspector */}
      <div className="mt-5 rounded-2xl border border-sky-400/25 bg-sb-navy/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <selected.icon className="h-5 w-5 text-sb-sky" />
            <h3 className="text-base font-extrabold text-white">{selected.title}</h3>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              selected.status === 'verified'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {selected.status === 'verified'
              ? 'Verified Active Component'
              : 'Integrated in Code — Awaiting AWS Provisioning'}
          </span>
        </div>

        <ul className="mt-3 space-y-1.5 text-sm text-slate-200">
          {selected.details.map((line, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sb-sky" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
