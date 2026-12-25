import React from 'react';
import { Cloud, Cpu, Database, Lock, Radio, Smartphone } from 'lucide-react';
import controlRoomImg from '../../assets/images/photos/control-room-eoc.webp';

export default function About() {
  const stack = [
    {
      icon: Smartphone,
      title: 'Offline-First Frontend PWA & Android Companion',
      items: [
        'React 18 + Vite + Tailwind CSS',
        'Three.js / React Three Fiber 3D',
        'Service Worker + IndexedDB Store-and-Forward',
        'Web BLE GATT, BroadcastChannel & Android Kotlin Mesh',
      ],
    },
    {
      icon: Lock,
      title: 'Security-Hardened Backend',
      items: ['Node.js + Express.js + Socket.IO', 'HttpOnly JWT + Server Sessions', 'CSRF Double-Submit Protection', 'Helmet, Rate Limiting & Zod'],
    },
    {
      icon: Database,
      title: 'MongoDB Atlas Data Layer',
      items: ['Users, Police, EMS, Rescue & Volunteers', 'EmergencyRequests (UUID + Escalation State)', 'Notifications, ACKs & Assignments', 'Immutable Activity Audit Logs'],
    },
    {
      icon: Cloud,
      title: 'AWS Cloud Integration',
      items: ['Amazon S3 Presigned Uploads', 'Amazon SES Verification Emails', 'Amazon Bedrock Priority Suggestions', 'Cloud Deployment & Monitoring Ready'],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl bg-[#040B18] p-8 text-white shadow-glass sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
              ABOUT SIGNALBRIDGE
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Bridging the last mile when disaster disrupts communications.
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
              SignalBridge was built to solve a critical real-world failure mode: during floods,
              cyclones, and grid blackouts, citizens in affected pockets lose mobile data while
              nearby shelters, emergency vehicles, or neighboring sectors maintain connectivity. One
              submitted SOS automatically flows across all verified available channels and
              responders without silent request drops.
            </p>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-white/10">
            <img
              src={controlRoomImg}
              alt="Emergency operations center communications room with hazard maps and radio dispatch desks"
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {stack.map((block) => {
          const Icon = block.icon;
          return (
            <div key={block.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sb-navy text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-sb-navy">{block.title}</h2>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-sb-muted">
                {block.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-sb-blue" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-3">
          <Radio className="mt-0.5 h-6 w-6 shrink-0 text-sb-amber" />
          <div>
            <h3 className="text-base font-bold text-sb-navy">Honest Communication Boundaries</h3>
            <p className="mt-1 text-sm text-amber-950">
              Standard web browsers cannot perform continuous background Bluetooth advertising or Wi-Fi
              Direct discovery. SignalBridge in the browser provides IndexedDB persistence,
              BroadcastChannel peer sync, Shelter Gateway ingestion, and user-initiated Web Bluetooth
              GATT transfers where supported, paired with a native Kotlin Android module in{' '}
              <code className="font-mono">android/</code> for persistent hardware BLE/Wi-Fi Direct
              relaying. Delivery status is never marked &ldquo;Delivered&rdquo; without explicit
              server or peer acknowledgement.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-start gap-3">
          <Cpu className="mt-0.5 h-6 w-6 shrink-0 text-sb-blue" />
          <div>
            <h3 className="text-base font-bold text-sb-navy">Human-in-the-Loop Multi-Responder Dispatch</h3>
            <p className="mt-1 text-sm text-sb-muted">
              Our AI triage assistant recommends urgency levels, responder routing (Police,
              Ambulance, Disaster Rescue, Trained Volunteers), and potential duplicates using
              Amazon Bedrock or deterministic bilingual EN/TA fallback. Verified humans and
              coordinators remain accountable for field safety and resolution confirmation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
