import React from 'react';
import { HelpCircle, PhoneCall, Radio, ShieldAlert, WifiOff } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function Contact() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#040B18] p-8 text-white shadow-glass">
        <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sb-sky">
          FIELD OPERATIONS GUIDE
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Help, Support & Offline Guide
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-300">
          Essential instructions for using SignalBridge in low-connectivity or zero-network emergencies.
        </p>
      </div>

      <div className="mt-6">
        <ModuleContextBanner
          photoKey="floodSandbags"
          badge="Citizen Continuity Guide"
          title="Step-by-Step Instructions When Networks Collapse"
          purpose="Learn how to save requests offline, trigger peer D2D relays, and when to contact official emergency numbers 112, 108, and 1070."
          tamilSummary="இது எதற்கு: இணையம் இல்லாத அவசர நிலையில் சிக்னல்பிரிட்ஜ் செயலியை எப்படிப் பயன்படுத்துவது என்பதை எளிதாகப் புரிந்துகொள்ள."
        />
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-950">
        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
        <div>
          <h2 className="font-bold">Official Emergency Service Disclaimer</h2>
          <p className="mt-1">{t('common.disclaimerEmergency')}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2 text-sb-navy">
            <WifiOff className="h-5 w-5 text-sb-amber" />
            <h2 className="text-lg font-bold">Using Offline Request Mode</h2>
          </div>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-sb-muted">
            <li>Install SignalBridge to your home screen when online (browser &ldquo;Add to Home Screen&rdquo;).</li>
            <li>If your network drops, open <strong>Offline Queue</strong> or <strong>Create Emergency Request</strong>.</li>
            <li>Submit the form—it automatically saves into durable local IndexedDB storage with 48h TTL.</li>
            <li>Your honest delivery status displays <strong>Saved Locally</strong> / <strong>Waiting for Connection</strong> until a real peer or server acknowledges receipt.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2 text-sb-navy">
            <Radio className="h-5 w-5 text-sb-blue" />
            <h2 className="text-lg font-bold">Device-to-Device Relay &amp; Shelter Gateways</h2>
          </div>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-sb-muted">
            <li>Open the <strong>Device Relay Hub</strong> to relay packets over <strong>Web Bluetooth GATT</strong> (supported Chromium browsers), local browser peer windows, or a local <strong>Shelter Gateway URL</strong>.</li>
            <li>For persistent background BLE &amp; Wi-Fi Direct multi-hop relays, install the companion Android Kotlin client.</li>
            <li>As soon as any carrier regains internet, idempotent synchronization uploads queued requests once without duplicates.</li>
            <li>Relevant verified Police, Ambulance, Rescue, and Volunteer teams are notified automatically with live ACK &amp; escalation tracking.</li>
          </ol>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2 text-sb-navy">
          <HelpCircle className="h-5 w-5 text-sb-blue" />
          <h2 className="text-lg font-bold">Platform Support Channels</h2>
        </div>
        <div className="mt-4 grid gap-4 text-sm text-sb-muted sm:grid-cols-2">
          <div className="rounded-xl bg-sb-bg p-4">
            <p className="font-semibold text-sb-navy">Coordinator Operations Desk</p>
            <p className="mt-1">support@signalbridge.org</p>
            <p className="mt-1 text-xs">For volunteer verification or community shelter onboarding.</p>
          </div>
          <div className="rounded-xl bg-sb-bg p-4">
            <p className="flex items-center gap-1.5 font-semibold text-sb-navy">
              <PhoneCall className="h-4 w-4 text-sb-success" /> National Disaster Helplines (India)
            </p>
            <p className="mt-1">Emergency: 112 • Ambulance: 108 • Disaster Mgmt: 1070 / 1077</p>
          </div>
        </div>
      </div>
    </div>
  );
}
