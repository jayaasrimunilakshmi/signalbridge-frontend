import { lazy, Suspense } from 'react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  BrainCircuit,
  Cloud,
  HeartHandshake,
  LogIn,
  Mic,
  PackageCheck,
  QrCode,
  Radio,
  Share2,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserPlus,
  WifiOff,
} from 'lucide-react';
import {
  AnimatedCounter,
  InteractiveCard,
  RevealSection,
} from '../../components/animations/MotionPrimitives';
import { useAuth } from '../../contexts/AuthContext';
import { syncService } from '../../services/syncService';

const HeroFloating3D = lazy(() => import('../../components/landing/HeroFloating3D'));
const HeroNetwork3D = lazy(() => import('../../components/animations/HeroNetwork3D'));
const InteractiveRelayDemo = lazy(() => import('../../components/landing/InteractiveRelayDemo'));
const VerifiedArchitectureDiagram = lazy(() =>
  import('../../components/landing/VerifiedArchitectureDiagram')
);
const ProductScreenshotsShowcase = lazy(() =>
  import('../../components/landing/ProductScreenshotsShowcase')
);
const DocumentaryMediaCredits = lazy(() =>
  import('../../components/landing/DocumentaryMediaCredits')
);

gsap.registerPlugin(ScrollTrigger);

function checkWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function Landing() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const rootRef = useRef(null);
  const storyRef = useRef(null);
  const storyProgressRef = useRef(0);
  const progressBarRef = useRef(null);

  const [webglReady] = useState(() => (typeof window !== 'undefined' ? checkWebGL() : false));
  const [activeScene, setActiveScene] = useState(0);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);

  useEffect(() => {
    let active = true;
    syncService
      .getPublicAnalytics()
      .then((data) => {
        if (active) {
          setStats(data);
          ScrollTrigger.refresh();
        }
      })
      .catch(() => {
        if (active) setStatsError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const interactive3DEnabled = webglReady && !prefersReducedMotion;

  useEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return;
    const ctx = gsap.context(() => {
      if (interactive3DEnabled && storyRef.current) {
        ScrollTrigger.create({
          trigger: storyRef.current,
          start: 'top 64px',
          end: 'bottom bottom',
          scrub: 0.35,
          onUpdate: (self) => {
            storyProgressRef.current = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.width = `${Math.round(self.progress * 100)}%`;
            }
          },
        });
      }

      ScrollTrigger.create({
        trigger: '.gsap-innovations-grid',
        start: 'top 95%',
        once: true,
        onEnter: () => {
          gsap.fromTo(
            '.gsap-stagger-card',
            { y: 18, opacity: 0.35 },
            {
              y: 0,
              opacity: 1,
              duration: 0.45,
              stagger: 0.06,
              ease: 'power2.out',
              clearProps: 'transform,opacity',
            }
          );
        },
      });
    }, rootRef);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [prefersReducedMotion, interactive3DEnabled]);

  const scrollToScene = useCallback(
    (sceneIdx) => {
      const clamped = Math.max(0, Math.min(7, sceneIdx));
      if (!interactive3DEnabled || !storyRef.current) {
        storyProgressRef.current = (clamped + 0.5) / 8;
        setActiveScene(clamped);
        return;
      }
      const rect = storyRef.current.getBoundingClientRect();
      const topStart = rect.top + window.scrollY - 64;
      const scrollable = Math.max(1, storyRef.current.offsetHeight - window.innerHeight + 64);
      const targetProgress = (clamped + 0.45) / 8;
      window.scrollTo({
        top: topStart + targetProgress * scrollable,
        behavior: 'smooth',
      });
    },
    [interactive3DEnabled]
  );

  const skipStory = () => {
    const el = document.getElementById('live-stats');
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const relaySteps = [
    {
      step: '01',
      device: 'Device A (Zero Network)',
      title: 'Create Offline Request',
      desc: 'Citizen captures category, need, and location in IndexedDB with a unique UUID and SHA-256 checksum.',
    },
    {
      step: '02',
      device: 'Device A → Device B',
      title: 'Transfer via Compact QR',
      desc: 'Device B physically scans the QR code, validates integrity, prevents duplicates, and records hop #1.',
    },
    {
      step: '03',
      device: 'Device B → Device C',
      title: 'Multi-Hop Relay Chain',
      desc: 'Requests can hop across multiple offline devices while preserving original request IDs and relay history.',
    },
    {
      step: '04',
      device: 'Device D (Online) → AWS',
      title: 'Idempotent Cloud Sync',
      desc: 'When any carrier reaches connectivity, requests sync to the backend for coordinator review and dispatch.',
    },
  ];

  const innovations = [
    {
      icon: Share2,
      tag: 'Innovation 1',
      title: 'Multi-Hop Offline QR Relay',
      desc: 'Relay emergency requests across multiple disconnected devices with UUID preservation, SHA-256 checks, and relay hop tracking.',
      to: '/citizen/relay-network',
      accent: 'text-sb-amber bg-amber-50',
    },
    {
      icon: BrainCircuit,
      tag: 'Innovation 2',
      title: 'AI Emergency Intelligence',
      desc: 'Explainable urgency prioritization, duplicate detection, and shortage insights via Amazon Bedrock or rule-based fallback.',
      to: '/admin/ai-intelligence',
      accent: 'text-sb-blue bg-blue-50',
    },
    {
      icon: Mic,
      tag: 'Innovation 3',
      title: 'Tamil & English Voice Assistant',
      desc: 'Accessible microphone-guided emergency reporting and spoken confirmation in Tamil and English for elderly or distressed users.',
      to: '/citizen/voice-assistant',
      accent: 'text-sb-cyan bg-cyan-50',
    },
    {
      icon: PackageCheck,
      tag: 'Innovation 4',
      title: 'Smart Resource Matching',
      desc: 'Matches requests against verified food, water, shelter, and medical inventory using quantity, availability, and proximity.',
      to: '/admin/resource-intelligence',
      accent: 'text-sb-success bg-emerald-50',
    },
    {
      icon: UserCheck,
      tag: 'Innovation 5',
      title: 'Intelligent Volunteer Dispatch',
      desc: 'Ranks verified volunteers by skills, availability, service area, and active workload—always requiring coordinator confirmation.',
      to: '/admin/smart-dispatch',
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      icon: TrendingUp,
      tag: 'Innovation 6',
      title: 'Predictive Demand Forecasting',
      desc: 'Transparent statistical trend analysis surfacing rising area-wise water, food, and medical demand.',
      to: '/admin/predictions',
      accent: 'text-purple-600 bg-purple-50',
    },
    {
      icon: BellRing,
      tag: 'Innovation 7',
      title: 'Geo-Based Emergency Alerts',
      desc: 'Coordinator-approved zone alerts, nearby shelter info, and cached offline resilience notices.',
      to: '/citizen/emergency-alerts',
      accent: 'text-sb-red bg-rose-50',
    },
  ];

  return (
    <div ref={rootRef}>
      {/* 2. Hero Header */}
      <section className="relative overflow-hidden bg-sb-midnight text-white hero-grid-bg">
        <div className="w-full px-2 py-8 sm:px-4 lg:py-10">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sb-sky">
                <Radio className="h-3.5 w-3.5" />
                SignalBridge 2.0 • Offline-First Emergency Ecosystem
              </div>

              <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] xl:text-6xl">
                <span className="block text-white">WHEN NETWORKS FAIL,</span>
                <span className="block gradient-text-cyan">HUMANITY CONNECTS.</span>
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                An intelligent, offline-first emergency communication network connecting people,
                volunteers and resources when every second matters.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/citizen/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-sb-blue px-5 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-blue-500"
                >
                  Request Assistance
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register?role=volunteer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <HeartHandshake className="h-4 w-4 text-sb-amber" />
                  Become a Volunteer
                </Link>
                <Link
                  to="/citizen/offline"
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-3 text-sm font-semibold text-sb-sky transition hover:bg-cyan-500/25"
                >
                  <WifiOff className="h-4 w-4" />
                  Offline Queue
                </Link>
                {!user && (
                  <>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      <LogIn className="h-4 w-4" />
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sb-amber px-4 py-3 text-sm font-bold text-sb-navy transition hover:bg-amber-400"
                    >
                      <UserPlus className="h-4 w-4" />
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <Suspense
                fallback={
                  <div className="h-[348px] w-full animate-pulse rounded-2xl border border-cyan-400/20 bg-slate-900/70" />
                }
              >
                <HeroFloating3D
                  onJumpToStory={() => {
                    if (!interactive3DEnabled && storyRef.current) {
                      storyRef.current.scrollIntoView({
                        behavior: prefersReducedMotion ? 'auto' : 'smooth',
                      });
                    } else {
                      scrollToScene(0);
                    }
                  }}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Scroll-Driven 8-Beat 3D Rescue Story */}
      <section
        ref={storyRef}
        className={`relative border-t border-white/10 bg-sb-midnight text-white ${
          interactive3DEnabled ? 'h-[380vh]' : 'py-6'
        }`}
      >
        <div
          className={
            interactive3DEnabled
              ? 'sticky top-16 flex min-h-[calc(100vh-4rem)] flex-col justify-center px-2 py-3 sm:px-4'
              : 'w-full px-2 sm:px-4'
          }
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-sb-sky">
                {interactive3DEnabled
                  ? 'Scroll-Driven 3D Rescue Story (Scenes 01–08)'
                  : '8-Step Rescue Storyboard (Static Accessible Mode)'}
              </span>
              {interactive3DEnabled && (
                <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-white/10 sm:block">
                  <div
                    ref={progressBarRef}
                    className="h-full rounded-full bg-gradient-to-r from-sb-red via-sb-sky to-sb-success"
                    style={{ width: '0%' }}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={skipStory}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/15"
            >
              Skip to Stats <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>

          <Suspense
            fallback={
              <div className="h-[58vh] min-h-[400px] max-h-[640px] w-full animate-pulse rounded-2xl border border-sky-400/20 bg-sb-navy/60" />
            }
          >
            <HeroNetwork3D
              progressRef={storyProgressRef}
              activeScene={activeScene}
              onSceneChange={setActiveScene}
              onSelectScene={scrollToScene}
            />
          </Suspense>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sb-sky" /> Cyan: Signal & Cloud
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sb-amber" /> Amber: QR Multi-Hop
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sb-red" /> Red: Offline SOS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sb-success" /> Green: Rescued
              </span>
            </div>
            <span className="text-slate-400">
              {interactive3DEnabled
                ? 'Scroll down to advance scenes • Works offline after first load'
                : 'Tap scenes 01–08 to explore'}
            </span>
          </div>
        </div>
      </section>

      {/* 7. Live Public Platform Statistics */}
      <section id="live-stats" className="border-b border-slate-200 bg-white py-10">
        <div className="w-full px-2 sm:px-4">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-sb-navy">Live Public Platform Statistics</h2>
              <p className="text-xs text-sb-muted">
                Real-time metrics queried directly from MongoDB (never simulated or hardcoded).
              </p>
            </div>
            <Link to="/resources" className="text-xs font-semibold text-sb-blue hover:underline">
              Explore Verified Resources →
            </Link>
          </div>

          {statsError ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-sb-muted">
              Live statistics are unavailable while offline. Offline QR capture and local queue remain active.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {[
                { label: 'Total Requests', val: stats?.totalRequests ?? 0, accent: 'text-sb-navy' },
                { label: 'Completed Requests', val: stats?.completedRequests ?? 0, accent: 'text-sb-success' },
                { label: 'Offline QR Synced', val: stats?.offlineSyncedRequests ?? 0, accent: 'text-sb-amber' },
                { label: 'Verified Resources', val: stats?.verifiedResources ?? 0, accent: 'text-sb-blue' },
                { label: 'Verified Volunteers', val: stats?.verifiedVolunteers ?? 0, accent: 'text-sb-navy' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-sb-bg p-4 text-center"
                >
                  <div className={`text-2xl font-extrabold sm:text-3xl ${stat.accent}`}>
                    {stats ? <AnimatedCounter value={stat.val} /> : '—'}
                  </div>
                  <div className="mt-1 text-xs font-medium text-sb-muted">{stat.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive SOS -> QR -> Multi-Hop Relay Simulator */}
      <section className="py-12">
        <div className="w-full px-2 sm:px-4">
          <Suspense
            fallback={
              <div className="h-96 w-full animate-pulse rounded-3xl border border-slate-200 bg-white" />
            }
          >
            <InteractiveRelayDemo />
          </Suspense>
        </div>
      </section>

      {/* 3. Emergency Communication Introduction */}
      <section className="py-12">
        <div className="w-full px-2 sm:px-4">
          <RevealSection className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-card">
              <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-sb-red">
                DISASTER COMMUNICATION GAP
              </span>
              <h2 className="mt-4 text-2xl font-bold text-sb-navy">
                When floods strike, cell towers fail before help arrives.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-sb-muted">
                Traditional emergency portals stall the moment cellular data drops. Affected
                residents cannot report urgent medical, water, food, or shelter needs—even when
                a passing responder or neighbor is only minutes away from a connected tower.
              </p>
            </div>

            <div className="rounded-2xl border border-sky-400/25 bg-sb-navy p-8 text-white shadow-card">
              <span className="inline-block rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sb-sky">
                SIGNALBRIDGE ARCHITECTURE
              </span>
              <h2 className="mt-4 text-2xl font-bold">
                Create offline → Transfer via QR → Relay → Sync to AWS → Human-approved dispatch.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                SignalBridge stores requests safely in IndexedDB, encodes them into tamper-checked
                QR payloads for physical device-to-device relay, and runs explainable AI triage once
                synchronized—keeping human coordinators in full control of every life-critical decision.
              </p>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 5. Four-Step Offline QR Relay Explanation */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="w-full px-2 sm:px-4">
          <RevealSection>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-extrabold text-sb-navy">
                  Four-Step Offline QR Relay Workflow
                </h2>
                <p className="mt-2 text-sm text-sb-muted">
                  Physical QR transfer requires line-of-sight scanning—never claiming wireless transmission without infrastructure.
                </p>
              </div>
              <Link
                to="/citizen/qr-scan"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sb-navy px-4 py-2 text-xs font-bold text-white hover:bg-sb-midnight"
              >
                <QrCode className="h-4 w-4 text-sb-sky" /> Open QR Scanner
              </Link>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relaySteps.map((item) => (
                <InteractiveCard
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-sb-bg p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-sb-blue">STEP {item.step}</span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] text-sb-muted border border-slate-200">
                      {item.device}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-sb-navy">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-sb-muted">{item.desc}</p>
                </InteractiveCard>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 6. Seven Innovation Showcase */}
      <section className="py-12">
        <div className="w-full px-2 sm:px-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-sb-blue">
              SignalBridge 2.0 Capabilities
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-sb-navy">
              Seven Core Innovations Built for Real Resilience
            </h2>
          </div>

          <div className="gsap-innovations-grid mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {innovations.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  to={item.to}
                  className="gsap-stagger-card group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:border-sb-blue"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider text-sb-muted">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-sb-navy group-hover:text-sb-blue">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-sb-muted">{item.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sb-blue">
                    Open Module <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Real App Screenshots in Phone & Laptop Frames */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="w-full px-2 sm:px-4">
          <Suspense
            fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-slate-100" />}
          >
            <ProductScreenshotsShowcase />
          </Suspense>
        </div>
      </section>

      {/* Freely Licensed Documentary Photos & Attribution Credits */}
      <section className="border-t border-slate-200 bg-sb-bg py-12">
        <div className="w-full px-2 sm:px-4">
          <Suspense
            fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-slate-200" />}
          >
            <DocumentaryMediaCredits />
          </Suspense>
        </div>
      </section>

      {/* 8. Volunteer and Citizen Participation */}
      <section className="border-y border-slate-200 bg-white py-12">
        <div className="grid w-full gap-5 px-2 sm:px-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-sb-bg p-8">
            <h3 className="text-xl font-extrabold text-sb-navy">For Citizens in Affected Zones</h3>
            <p className="mt-2 text-sm text-sb-muted">
              Submit requests in English or Tamil with zero internet, keep everything safely queued in
              IndexedDB, and relay requests to nearby volunteers via QR.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/citizen/create"
                className="rounded-xl bg-sb-blue px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-600"
              >
                Create Emergency Request
              </Link>
              <Link
                to="/register?role=citizen"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-sb-navy hover:bg-slate-50"
              >
                Register Citizen Account
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-sb-navy p-8 text-white">
            <h3 className="text-xl font-extrabold">For Verified Volunteers & Coordinators</h3>
            <p className="mt-2 text-sm text-slate-300">
              Scan offline QR requests during field outreach, register verified shelter/food/water
              inventory, and coordinate AI-assisted emergency response safely.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/register?role=volunteer"
                className="rounded-xl bg-sb-amber px-4 py-2.5 text-xs font-bold text-sb-navy hover:bg-amber-400"
              >
                Join as Volunteer
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10"
              >
                Coordinator Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Clickable Verified Architecture & Cloud Adapter Status */}
      <section className="bg-sb-midnight py-12 text-white">
        <div className="w-full space-y-6 px-2 sm:px-4">
          <Suspense
            fallback={
              <div className="h-80 w-full animate-pulse rounded-3xl border border-white/10 bg-sb-navy" />
            }
          >
            <VerifiedArchitectureDiagram />
          </Suspense>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Cloud className="h-4 w-4 text-sb-sky" />
              <span>
                Local verified fallbacks run with zero AWS credentials; S3, Bedrock, SES, and SNS activate automatically when configured.
              </span>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sb-sky hover:underline"
            >
              <ShieldCheck className="h-4 w-4" /> View Security & Architecture Details →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
