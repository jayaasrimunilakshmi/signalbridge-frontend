import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CloudUpload, Radio, ShieldCheck, Wifi } from 'lucide-react';
import waterRescueImg from '../../assets/images/photos/water-rescue-boat.webp';

export default function HowItWorks() {
  const workflows = [
    {
      icon: Wifi,
      title: '1. Online Single-SOS Multi-Responder Routing',
      desc: 'When internet is available, citizens submit one request in plain English or via voice intake. The backend creates a canonical incident with unique UUID, optionally uploads media to private S3, scores urgency with Bedrock or deterministic fallback, and notifies relevant verified Police, Ambulance, Rescue, and trained Volunteer units via Socket.IO + persistent ACK tracking.',
    },
    {
      icon: Radio,
      title: '2. Automatic Offline Store-and-Forward & D2D Relay',
      desc: 'When internet fails, requests persist immediately in IndexedDB with 48-hour expiry, SHA-256 packet integrity, and zero PII. Delivery state remains honestly marked SAVED_LOCALLY / WAITING_FOR_CONNECTION until transmitted via Web Bluetooth GATT, local browser peers, a local relief Shelter Gateway, or the native Android Kotlin BLE/Wi-Fi Direct module.',
    },
    {
      icon: CloudUpload,
      title: '3. Idempotent Cloud Synchronization & Deduplication',
      desc: 'As soon as any relay carrier regains connectivity, batched envelopes transmit to /api/sync/batch and /api/relay/gateway. The server deduplicates by UUID and content checksum, merges multi-hop relay history cleanly, and preserves no-lost-request audit trails.',
    },
    {
      icon: ShieldCheck,
      title: '4. Atomic Locking, Backup Escalation & Verified Resolution',
      desc: 'When a responder accepts an incident, an atomic database lock prevents duplicate claims. Accepting never falsely marks the incident RESOLVED. If connectivity drops, assignments mark unconfirmed; if a responder cannot continue or misses check-in deadlines, automatic escalation broadcasts to eligible backup units until verified completion.',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl bg-[#040B18] p-8 text-white shadow-glass sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
              TECHNICAL WORKFLOW
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              How SignalBridge Works
            </h1>
            <p className="mt-3 max-w-3xl text-base text-slate-300">
              ONE SOS &rarr; MULTIPLE RELEVANT RESPONDERS &rarr; AUTOMATIC DELIVERY &rarr; ACKNOWLEDGEMENT &rarr; SMART ASSIGNMENT &rarr; BACKUP ESCALATION &rarr; VERIFIED RESOLUTION.
            </p>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-white/10">
            <img
              src={waterRescueImg}
              alt="Water rescue team in an inflatable boat navigating floodwaters"
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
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
            Ready to test offline SOS storage and store-and-forward D2D relay in your browser?
          </span>
        </div>
        <Link
          to="/citizen/offline"
          className="rounded-xl bg-sb-amber px-4 py-2.5 text-xs font-bold text-sb-navy hover:bg-amber-400"
        >
          Launch Offline Relay Hub
        </Link>
      </div>
    </div>
  );
}
