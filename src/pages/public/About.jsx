import React from 'react';
import { Cloud, Cpu, Database, Lock, QrCode, Smartphone } from 'lucide-react';

export default function About() {
  const stack = [
    {
      icon: Smartphone,
      title: 'Offline-First Frontend PWA',
      items: ['React 18 + Vite + Tailwind CSS', 'Three.js / React Three Fiber 3D', 'Service Worker + IndexedDB', 'QRCode & Html5-QRCode'],
    },
    {
      icon: Lock,
      title: 'Security-Hardened Backend',
      items: ['Node.js + Express.js', 'HttpOnly JWT + Server Sessions', 'CSRF Double-Submit Protection', 'Helmet, Rate Limiting & Zod'],
    },
    {
      icon: Database,
      title: 'MongoDB Atlas Data Layer',
      items: ['Users & Verified Volunteers', 'EmergencyRequests (UUID)', 'Resources & Assignments', 'Immutable Activity Audit Logs'],
    },
    {
      icon: Cloud,
      title: 'AWS Cloud Integration',
      items: ['Amazon S3 Presigned Uploads', 'Amazon SES Verification Emails', 'AWS Amplify Frontend Hosting', 'AWS App Runner Backend API'],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#040B18] p-8 text-white shadow-glass sm:p-10">
        <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
          ABOUT SIGNALBRIDGE
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Bridging the last mile when disaster disrupts communications.
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
          SignalBridge was built to solve a critical real-world failure mode: during floods,
          cyclones, and grid blackouts, citizens in affected pockets lose mobile data while nearby
          zones still have intermittent connectivity. Instead of failing silently, SignalBridge
          empowers local physical QR relaying backed by secure cloud coordination.
        </p>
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
          <QrCode className="mt-0.5 h-6 w-6 shrink-0 text-sb-amber" />
          <div>
            <h3 className="text-base font-bold text-sb-navy">Realistic Communication Boundaries</h3>
            <p className="mt-1 text-sm text-amber-950">
              SignalBridge does not claim long-range wireless transmission without infrastructure.
              Offline QR codes require physical line-of-sight scanning between devices, and Web
              Bluetooth is offered strictly as an experimental browser check when supported.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-start gap-3">
          <Cpu className="mt-0.5 h-6 w-6 shrink-0 text-sb-blue" />
          <div>
            <h3 className="text-base font-bold text-sb-navy">Human-in-the-Loop AI Triage</h3>
            <p className="mt-1 text-sm text-sb-muted">
              Our AI triage assistant recommends urgency levels, resource categories, and potential
              duplicates using configurable LLM providers or a deterministic rule-based fallback.
              Coordinators always make the final verification and dispatch decisions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
