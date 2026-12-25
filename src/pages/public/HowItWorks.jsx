import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CloudUpload, QrCode, ShieldCheck, Wifi } from 'lucide-react';

export default function HowItWorks() {
  const workflows = [
    {
      icon: Wifi,
      title: '1. Online Request Process',
      desc: 'When internet is available, citizens sign in and submit emergency requests directly to the backend API. Each request receives a unique UUID, optional S3 attachment presigned upload, and an advisory AI urgency classification.',
    },
    {
      icon: QrCode,
      title: '2. Offline QR Transfer (Zero-Network Zones)',
      desc: 'When offline, the PWA saves validated requests in IndexedDB and generates a versioned v1 QR code containing only essential request data (UUID, category, description, approximate location, timestamp, and checksum — never passwords or personal tokens). A nearby volunteer or citizen scans the QR code to carry it out of the dead zone.',
    },
    {
      icon: CloudUpload,
      title: '3. Cloud Synchronization Engine',
      desc: 'As soon as the receiving device regains internet connectivity and is authenticated, the sync engine transmits queued requests in a batch to /api/sync/batch. The backend deduplicates by UUID, flags conflicts if server status progressed, and updates local sync indicators.',
    },
    {
      icon: ShieldCheck,
      title: '4. Coordinator & Volunteer Workflow',
      desc: 'Verified coordinators review incoming requests, confirm urgency levels, inspect potential duplicates, approve volunteer accounts and resource listings, and assign verified volunteers who update task progress through completion.',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#040B18] p-8 text-white shadow-glass sm:p-10">
        <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
          TECHNICAL WORKFLOW
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          How SignalBridge Works
        </h1>
        <p className="mt-3 max-w-3xl text-base text-slate-300">
          End-to-end resilience combining offline IndexedDB queues, physical QR relay, and AWS cloud coordination.
        </p>
      </div>

      <div className="mt-10 space-y-6">
        {workflows.map((wf) => {
          const Icon = wf.icon;
          return (
            <div key={wf.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sb-blue text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-sb-navy">{wf.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-sb-muted">{wf.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sb-navy p-6 text-white">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-sb-success" />
          <span className="text-sm font-medium">
            Ready to test offline QR creation and scanning in your browser?
          </span>
        </div>
        <Link
          to="/citizen/offline"
          className="rounded-xl bg-sb-amber px-4 py-2.5 text-xs font-bold text-sb-navy hover:bg-amber-400"
        >
          Launch Offline QR Hub
        </Link>
      </div>
    </div>
  );
}
