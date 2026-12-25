import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  BrainCircuit,
  Camera,
  Cloud,
  CloudRain,
  Compass,
  HeartHandshake,
  LogIn,
  Mic,
  PackageCheck,
  QrCode,
  Radio,
  Share2,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  AnimatedCounter,
  RevealSection,
  TiltGlassCard,
} from '../../components/animations/MotionPrimitives';
import { useAuth } from '../../contexts/AuthContext';
import { syncService } from '../../services/syncService';

const HeroTowerEnvironment3D = lazy(() =>
  import('../../components/animations/HeroTowerEnvironment3D')
);
const HeroNetwork3D = lazy(() => import('../../components/animations/HeroNetwork3D'));
const Workflow3DStage = lazy(() => import('../../components/landing/Workflow3DStage'));
const InteractiveRelayDemo = lazy(() =>
  import('../../components/landing/InteractiveRelayDemo')
);
const LiveNetworkTopology = lazy(() =>
  import('../../components/landing/LiveNetworkTopology')
);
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
  const heroPointerRef = useRef({ x: 0, y: 0 });

  const [webglReady] = useState(() => (typeof window !== 'undefined' ? checkWebGL() : false));
  const [heroView, setHeroView] = useState('overview');
  const [heroStorm, setHeroStorm] = useState(true);
  const [activeScene, setActiveScene] = useState(0);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);

  const interactive3DEnabled = webglReady && !prefersReducedMotion;
  const experienceRoute = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'volunteer'
      ? '/volunteer'
      : '/citizen'
    : '/citizen/offline';

  useEffect(() => {
    let mounted = true;
    syncService
      .getPublicAnalytics()
      .then((data) => {
        if (mounted) {
          setStats(data || null);
          ScrollTrigger.refresh();
        }
      })
      .catch(() => {
        if (mounted) setStatsError(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return undefined;
    const ctx = gsap.context(() => {
      if (interactive3DEnabled && storyRef.current) {
        ScrollTrigger.create({
          trigger: storyRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.05,
          onUpdate: (self) => {
            storyProgressRef.current = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.width = `${Math.round(self.progress * 100)}%`;
            }
          },
        });
      }

      ScrollTrigger.create({
        trigger: '.hero-section-root',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (self) => {
          const el = document.querySelector('.hero-hud-float');
          if (el) {
            el.style.transform = `translate3d(0, ${Math.round(self.progress * -28)}px, 0)`;
          }
        },
      });

      ScrollTrigger.create({
        trigger: '.gsap-features-grid',
        start: 'top 92%',
        once: true,
        onEnter: () => {
          gsap.fromTo(
            '.gsap-feature-card',
            { y: 18, opacity: 0.45 },
            {
              y: 0,
              opacity: 1,
              duration: 0.45,
              stagger: 0.05,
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
      const clamped = Math.max(0, Math.min(5, sceneIdx));
      if (!interactive3DEnabled || !storyRef.current) {
        storyProgressRef.current = (clamped + 0.5) / 6;
        setActiveScene(clamped);
        return;
      }
      const rect = storyRef.current.getBoundingClientRect();
      const topStart = rect.top + window.scrollY - 64;
      const scrollable = Math.max(1, storyRef.current.offsetHeight - window.innerHeight + 64);
      const targetProgress = (clamped + 0.42) / 6;
      window.scrollTo({
        top: topStart + targetProgress * scrollable,
        behavior: 'smooth',
      });
    },
    [interactive3DEnabled]
  );

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleHeroPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    heroPointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    heroPointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handleHeroPointerLeave = () => {
    heroPointerRef.current.x = 0;
    heroPointerRef.current.y = 0;
  };

  const platformFeatures = [
    {
      icon: WifiOff,
      tag: 'Core 01',
      title: 'Offline IndexedDB Request Vault',
      desc: 'Capture critical emergency reports with zero connectivity; persisted safely in IndexedDB and synchronized automatically once signal returns.',
      to: '/citizen/create',
      accent: 'text-sky-300 bg-sky-500/15 border-sky-400/20',
    },
    {
      icon: Share2,
      tag: 'Core 02',
      title: 'Multi-Hop Cryptographic QR Relay',
      desc: 'Line-of-sight peer-to-peer v2 QR packets verified via SHA-256 checksums, tracking device hop paths without transmitting private credentials.',
      to: '/citizen/relay-network',
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/20',
    },
    {
      icon: BrainCircuit,
      tag: 'Core 03',
      title: 'Explainable AI Urgency Triage',
      desc: 'Deterministic and AWS Bedrock-ready urgency scoring surfaces critical medical, rescue, and shelter cases while reserving final approval for coordinators.',
      to: '/admin/ai-intelligence',
      accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/20',
    },
    {
      icon: Mic,
      tag: 'Core 04',
      title: 'Bilingual Tamil & English Voice Intake',
      desc: 'Rapid structured intake supporting local browser speech synthesis/recognition and emergency parsing in Tamil and English.',
      to: '/citizen/voice-assistant',
      accent: 'text-sky-300 bg-blue-500/15 border-blue-400/20',
    },
    {
      icon: PackageCheck,
      tag: 'Core 05',
      title: 'Inventory Matching & Shortage Radar',
      desc: 'Continuously aligns pending citizen requests against verified water, food, medical, and shelter inventory across affected wards.',
      to: '/admin/resource-intelligence',
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/20',
    },
    {
      icon: UserCheck,
      tag: 'Core 06',
      title: 'Smart Dispatch & Geo-Zone Alerts',
      desc: 'Ranks available verified volunteers by proximity, capacity, and specialization while publishing cached official emergency notices.',
      to: '/citizen/emergency-alerts',
      accent: 'text-rose-300 bg-rose-500/15 border-rose-400/20',
    },
  ];

  const roleCards = [
    {
      role: 'Administrator / Control Center',
      badge: 'Command Authority',
      summary:
        'Full operational command across emergency triage, AI risk scoring, volunteer verification, supply allocation, and tamper-evident audit logs.',
      capabilities: [
        'Approve incoming offline QR batches & review conflict warnings',
        'Inspect demand forecasts, shortages & duplicate clusters',
        'Verify responder credentials & publish zone advisories',
      ],
      primaryTo: user?.role === 'admin' ? '/admin' : '/login',
      primaryLabel: user?.role === 'admin' ? 'Open Command Center' : 'Control Center Login',
      secondaryTo: '/admin/analytics',
      secondaryLabel: 'Reports & Telemetry',
      borderClass: 'border-sky-400/25',
      icon: ShieldCheck,
      iconBg: 'bg-sb-blue/20 text-sky-300',
    },
    {
      role: 'Rescue Team',
      badge: 'Tactical Dispatch',
      summary:
        'Coordinate field extractions and zone deployments using real priority rankings, sector coordinates, and verified local staging shelters.',
      capabilities: [
        'Follow human-approved smart dispatch priority assignments',
        'Navigate verified sector alerts and nearby supply depots',
        'Track real-time extraction status from dispatch to completion',
      ],
      primaryTo: user?.role === 'admin' ? '/admin/smart-dispatch' : '/volunteer/assigned',
      primaryLabel: 'Open Dispatch Operations',
      secondaryTo: '/citizen/emergency-alerts',
      secondaryLabel: 'View Active Zone Alerts',
      borderClass: 'border-cyan-400/25',
      icon: Compass,
      iconBg: 'bg-cyan-500/20 text-cyan-300',
    },
    {
      role: 'Volunteers',
      badge: 'Field Continuity',
      summary:
        'Act as physical connectivity bridges between blackout neighborhoods and active towers while managing frontline emergency relief inventory.',
      capabilities: [
        'Scan stranded citizens’ offline QR codes into local carrier queue',
        'Auto-sync multi-hop requests immediately upon regaining coverage',
        'Manage available water, medical, shelter & food stock',
      ],
      primaryTo: user?.role === 'volunteer' ? '/volunteer' : '/register?role=volunteer',
      primaryLabel: user?.role === 'volunteer' ? 'Volunteer Console' : 'Register as Volunteer',
      secondaryTo: '/citizen/qr-scan',
      secondaryLabel: 'Launch QR Relay Scanner',
      borderClass: 'border-emerald-400/25',
      icon: HeartHandshake,
      iconBg: 'bg-emerald-500/20 text-emerald-300',
    },
  ];

  const responsePipeline = [
    {
      step: '01',
      title: 'Incident Detection',
      detail: 'Citizens or sensors log distress offline into IndexedDB when cellular links drop.',
    },
    {
      step: '02',
      title: 'Signed QR Packaging',
      detail: 'Zero-PII v2 payload is signed with pure-JS SHA-256 integrity verification.',
    },
    {
      step: '03',
      title: 'Edge Carrier Relay',
      detail: 'Passing responders scan and carry packets physically out of disrupted sectors.',
    },
    {
      step: '04',
      title: 'Gateway Deduplication',
      detail: 'First connected device syncs to Express/MongoDB via idempotent UUID check.',
    },
    {
      step: '05',
      title: 'AI Triage & Matching',
      detail: 'Advisories evaluate urgency and shortage impacts for coordinator review.',
    },
    {
      step: '06',
      title: 'Dispatch & Recovery',
      detail: 'Verified rescue teams respond on the ground until resolution is logged.',
    },
  ];

  return (
    <div ref={rootRef} className="bg-[#030712] text-white">
      {/* 1. Full-Screen Cinematic 3D Hero */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="hero-section-root relative flex min-h-[100svh] w-full items-center overflow-hidden bg-[#030712] pb-16 pt-24 sm:pt-28"
      >
        {/* Full-Bleed Realistic 3D World Layer */}
        <div className="absolute inset-0 z-0">
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#030712] via-[#07152a] to-[#0b2340]">
                <div className="flex flex-col items-center gap-3 text-xs font-medium tracking-widest text-sky-300/80 uppercase">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-sky-400/25 border-t-sky-400" />
                  <span>Initializing 3D Terrain &amp; Signal Field</span>
                </div>
              </div>
            }
          >
            <HeroTowerEnvironment3D
              viewMode={heroView}
              stormActive={heroStorm}
              pointerRef={heroPointerRef}
            />
          </Suspense>
        </div>

        {/* Cinematic Dark Gradient Scrims for High-Contrast Editorial Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#030712]/90 via-[#030712]/60 to-[#030712]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#030712] to-transparent"
        />

        {/* Foreground Content & Floating Interactive UI Elements */}
        <div className="relative z-20 mx-auto grid w-full max-w-[1440px] items-end gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-[#07152c]/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-sky-200 backdrop-blur-md">
              <Radio className="h-3.5 w-3.5 text-sb-sky" />
              <span>SignalBridge • Offline-First Emergency Continuity</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl xl:text-[4.25rem] xl:leading-[1.04]">
              <span className="block">COMMUNICATION</span>
              <span className="block gradient-text-cyan">NEVER STOPS.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-xl">
              Intelligent emergency communication and coordination when connectivity matters most.
            </p>

            {/* Primary Required CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => jumpTo('story')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-[#030712] shadow-glass transition hover:bg-sky-100"
              >
                <span>Explore SignalBridge</span>
                <ArrowDown className="h-4 w-4" />
              </button>

              <Link
                to={experienceRoute}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-sky-400/35 bg-sb-blue/90 px-6 py-3.5 text-sm font-bold text-white shadow-glow transition hover:bg-sb-blue"
              >
                <span>Experience the Platform</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Direct Functional Emergency & Auth Entry Points */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              <Link
                to="/citizen/create"
                className="inline-flex items-center gap-1.5 font-semibold text-sky-300 transition hover:text-white"
              >
                <WifiOff className="h-3.5 w-3.5" /> Create Offline SOS
              </Link>
              <Link
                to="/citizen/qr-scan"
                className="inline-flex items-center gap-1.5 font-semibold text-slate-300 transition hover:text-white"
              >
                <QrCode className="h-3.5 w-3.5" /> Relay QR Scanner
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-300 transition hover:text-white"
                >
                  <LogIn className="h-3.5 w-3.5" /> Coordinator / Volunteer Sign In
                </Link>
              )}
            </div>
          </motion.div>

          {/* Floating Minimalist Interactive 3D Telemetry & Camera Controls */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="hero-hud-float lg:col-span-5 lg:justify-self-end lg:w-full lg:max-w-md"
          >
            <div className="glass-panel-premium rounded-3xl p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    Real-Time Environment Telemetry
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-white">
                    {stats
                      ? `${stats.totalRequests ?? 0} Tracked Requests • Sync Active`
                      : 'Local Offline Vault Ready'}
                  </p>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]" />
              </div>

              {/* 3D Camera Perspective Selector */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <Camera className="h-3.5 w-3.5 text-sky-300" />
                  3D Camera Perspective
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Hero 3D camera angles">
                  {[
                    { id: 'overview', label: 'Valley View' },
                    { id: 'tower', label: 'Tower Array' },
                    { id: 'relay', label: 'Relay Link' },
                  ].map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      aria-pressed={heroView === cam.id}
                      onClick={() => setHeroView(cam.id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        heroView === cam.id
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weather & Interactive Link Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                <button
                  type="button"
                  aria-pressed={heroStorm}
                  onClick={() => setHeroStorm((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  {heroStorm ? (
                    <>
                      <CloudRain className="h-3.5 w-3.5 text-sky-300" /> Storm Simulation On
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-300" /> Calm Night Mist
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => jumpTo('live-network')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 transition hover:text-white"
                >
                  Live Topology <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="architectural-hairline h-px w-full" />

      {/* 2. Continuous 6-Scene Scroll-Based 3D Storytelling */}
      <section
        id="story"
        ref={storyRef}
        className={`relative bg-[#040A17] ${interactive3DEnabled ? 'h-[390vh]' : 'py-12'}`}
      >
        <div
          className={
            interactive3DEnabled
              ? 'sticky top-16 flex min-h-[calc(100vh-4rem)] flex-col justify-center mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8'
              : 'mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8'
          }
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                Scroll-Driven 3D Sequence • Scenes 01–06
              </span>
              <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {interactive3DEnabled
                  ? 'From Baseline Signal to Disruption, Relay, Coordination & Recovery'
                  : '6-Stage Emergency Communication Sequence'}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {interactive3DEnabled && (
                <div className="hidden h-1.5 w-36 overflow-hidden rounded-full bg-white/10 sm:block">
                  <div
                    ref={progressBarRef}
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-emerald-400"
                    style={{ width: '0%' }}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => jumpTo('how-it-works')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
              >
                Skip Sequence <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="h-[64vh] min-h-[430px] w-full animate-pulse rounded-2xl border border-white/10 bg-[#081226]" />
            }
          >
            <HeroNetwork3D
              progressRef={storyProgressRef}
              activeScene={activeScene}
              onSceneChange={setActiveScene}
              onSelectScene={scrollToScene}
            />
          </Suspense>
        </div>
      </section>

      {/* 3. Section A: How SignalBridge Works (Interactive 3D Pipeline + QR Simulator) */}
      <section id="how-it-works" className="border-t border-white/10 bg-[#030712] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1440px] space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
                Section A • How SignalBridge Works
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Communication Continuity Across Broken Networks
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Select any communication stage to inspect the live 3D hardware flow from offline device capture to verified dispatch.
              </p>
            </div>
            <Link
              to="/how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/10"
            >
              Read Technical Guide <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <Suspense fallback={<div className="h-[420px] w-full animate-pulse rounded-3xl bg-[#071124]" />}>
            <Workflow3DStage />
          </Suspense>

          <div className="pt-2">
            <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-white/5" />}>
              <InteractiveRelayDemo />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 4. Section B: Platform Features (Glass Cards with Subtle 3D Hover Interactions) */}
      <section id="features" className="border-t border-white/10 bg-[#050C1B] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
              Section B • Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Engineered for Reliability Under Failure
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Every SignalBridge module operates cleanly online or degrades gracefully into offline storage and peer QR transfer.
            </p>
          </div>

          <div className="gsap-features-grid mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {platformFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.title} to={item.to} className="gsap-feature-card block focus:outline-none">
                  <TiltGlassCard className="glass-panel-premium flex h-full flex-col justify-between rounded-3xl p-6 transition hover:border-sky-400/35">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${item.accent}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-white">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                    </div>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                      Open Live Module <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </TiltGlassCard>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Section C: Role-Based Access (Administrator, Rescue Team, Volunteers) */}
      <section id="roles" className="border-t border-white/10 bg-[#030712] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
              Section C • Role-Based Operations
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Three Coordinated Operational Identities
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Dedicated access controls keep sensitive audit decisions server-validated while empowering responders on the ground.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {roleCards.map((card) => {
              const Icon = card.icon;
              return (
                <TiltGlassCard
                  key={card.role}
                  className={`glass-panel-premium flex flex-col justify-between rounded-3xl border ${card.borderClass} p-7`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.iconBg}`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        {card.badge}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-extrabold text-white">{card.role}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{card.summary}</p>

                    <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
                      {card.capabilities.map((cap) => (
                        <li key={cap} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 flex flex-col gap-2.5">
                    <Link
                      to={card.primaryTo}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sb-blue px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500"
                    >
                      <span>{card.primaryLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={card.secondaryTo}
                      className="inline-flex min-h-[38px] w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      {card.secondaryLabel}
                    </Link>
                  </div>
                </TiltGlassCard>
              );
            })}
          </div>

          {/* Direct Citizen Access Callout */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-sky-300" />
              <p className="text-sm text-slate-200">
                <strong className="text-white">Affected Citizens:</strong> Submit bilingual assistance requests online or offline without prior setup.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/citizen/create"
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#030712] transition hover:bg-sky-100"
              >
                Create SOS Request
              </Link>
              <Link
                to="/register?role=citizen"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Register Citizen Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Section D: Live Network Visualization + Verified Database KPIs */}
      <section id="live-network" className="border-t border-white/10 bg-[#040A17] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1440px] space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
                Section D • Live Network Visualization
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Operational Platform Status & Verified Telemetry
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Real counts pulled live from MongoDB via{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-sky-200">
                  /api/analytics/public
                </code>{' '}
                and{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-sky-200">
                  /api/health
                </code>
                .
              </p>
            </div>
            <Link to="/resources" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:text-white">
              Explore Verified Resources <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {statsError ? (
            <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-200">
              Live database telemetry is unavailable while offline. Offline QR request creation and IndexedDB queuing remain operational.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {[
                { label: 'Total Requests', val: stats?.totalRequests ?? 0, accent: 'text-white' },
                { label: 'Completed Requests', val: stats?.completedRequests ?? 0, accent: 'text-emerald-400' },
                { label: 'Offline QR Synced', val: stats?.offlineSyncedRequests ?? 0, accent: 'text-amber-300' },
                { label: 'Verified Resources', val: stats?.verifiedResources ?? 0, accent: 'text-sky-300' },
                { label: 'Verified Volunteers', val: stats?.verifiedVolunteers ?? 0, accent: 'text-white' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="glass-panel-premium rounded-2xl p-5 text-center"
                >
                  <div className={`text-2xl font-extrabold sm:text-3xl ${stat.accent}`}>
                    {stats ? <AnimatedCounter value={stat.val} /> : '—'}
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          <Suspense fallback={<div className="h-[440px] w-full animate-pulse rounded-3xl bg-[#071124]" />}>
            <LiveNetworkTopology stats={stats} statsError={statsError} />
          </Suspense>
        </div>
      </section>

      {/* 7. Section E: Emergency Response Workflow & Verified Architecture */}
      <section id="workflow" className="border-t border-white/10 bg-[#030712] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1440px] space-y-12 px-4 sm:px-6 lg:px-8">
          <RevealSection>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
                  Section E • Emergency Response Workflow
                </span>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  From Incident Detection to Verified Relief
                </h2>
              </div>
              <Link
                to="/citizen/offline"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#030712] hover:bg-sky-100"
              >
                <QrCode className="h-3.5 w-3.5" /> Test Offline Hub
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {responsePipeline.map((stage) => (
                <div
                  key={stage.step}
                  className="glass-panel-premium rounded-2xl p-5"
                >
                  <span className="text-xs font-extrabold text-sky-300">STEP {stage.step}</span>
                  <h3 className="mt-2 text-sm font-bold text-white">{stage.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{stage.detail}</p>
                </div>
              ))}
            </div>
          </RevealSection>

          <Suspense fallback={<div className="h-80 w-full animate-pulse rounded-3xl bg-[#071124]" />}>
            <VerifiedArchitectureDiagram />
          </Suspense>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Cloud className="h-4 w-4 text-sky-300" />
              <span>
                Local verified fallbacks run without AWS credentials; Amazon S3, Bedrock, SES & SNS activate automatically when provisioned.
              </span>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4" /> Security & Infrastructure Docs →
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Preserved Genuine App Proof & Freely Licensed Documentary Evidence */}
      <section className="border-t border-slate-200 bg-white py-14 text-sb-text">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-slate-100" />}>
            <ProductScreenshotsShowcase />
          </Suspense>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-sb-bg py-14 text-sb-text">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-slate-200" />}>
            <DocumentaryMediaCredits />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
