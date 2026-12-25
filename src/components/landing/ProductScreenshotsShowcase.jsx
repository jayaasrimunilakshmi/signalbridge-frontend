import React from 'react';
import { Laptop, Smartphone } from 'lucide-react';
import phoneCreateImg from '../../assets/images/screenshots/phone-create.webp';
import phoneVoiceImg from '../../assets/images/screenshots/phone-voice.webp';
import laptopRelayImg from '../../assets/images/screenshots/laptop-relay.webp';
import laptopAlertsImg from '../../assets/images/screenshots/laptop-alerts.webp';

export default function ProductScreenshotsShowcase() {
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-sb-blue">
          Real Application Views
        </span>
        <h2 className="mt-1 text-3xl font-extrabold text-sb-navy">
          Built for Phones in the Field and Laptops in Command
        </h2>
        <p className="mt-2 text-sm text-sb-muted">
          Actual screenshots captured directly from the running SignalBridge PWA across mobile and desktop viewports.
        </p>
      </div>

      {/* Top Pair: Laptop Relay + Phone Create */}
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Laptop Frame 1 */}
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-glass">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Laptop className="h-3.5 w-3.5 text-sb-sky" /> /citizen/relay-network
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-sb-bg">
              <img
                src={laptopRelayImg}
                alt="SignalBridge Offline Relay Network console showing local queue metrics and store-and-forward relay status on desktop"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
          <div className="mx-auto h-3 w-4/5 rounded-b-xl bg-slate-700" />
          <p className="mt-3 text-xs font-semibold text-sb-navy">
            Offline Store-and-Forward Relay Console — tracks IndexedDB device alias, multi-hop relay chain, and server synchronization state.
          </p>
        </div>

        {/* Phone Frame 1 */}
        <div className="mx-auto w-full max-w-[280px] lg:col-span-4">
          <div className="rounded-[2.2rem] border-4 border-slate-800 bg-slate-900 p-2.5 shadow-glass">
            <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-slate-700" />
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <img
                src={phoneCreateImg}
                alt="SignalBridge Create Emergency Request screen in guest offline mode on a mobile phone"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-sb-navy">
            <Smartphone className="mr-1 inline h-3.5 w-3.5 text-sb-blue" />
            Mobile Offline SOS Form — saves straight to IndexedDB without internet.
          </p>
        </div>
      </div>

      {/* Bottom Pair: Phone Voice + Laptop Alerts */}
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Phone Frame 2 */}
        <div className="order-2 mx-auto w-full max-w-[280px] lg:order-1 lg:col-span-4">
          <div className="rounded-[2.2rem] border-4 border-slate-800 bg-slate-900 p-2.5 shadow-glass">
            <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-slate-700" />
            <div className="overflow-hidden rounded-[1.5rem] bg-white">
              <img
                src={phoneVoiceImg}
                alt="SignalBridge Tamil and English Voice Emergency Assistant interface on mobile"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-sb-navy">
            <Smartphone className="mr-1 inline h-3.5 w-3.5 text-sb-amber" />
            Bilingual Voice Assistant — English & Tamil (`தமிழ்`) emergency intake.
          </p>
        </div>

        {/* Laptop Frame 2 */}
        <div className="order-1 lg:order-2 lg:col-span-8">
          <div className="rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-glass">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Laptop className="h-3.5 w-3.5 text-sb-sky" /> /citizen/emergency-alerts
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-sb-bg">
              <img
                src={laptopAlertsImg}
                alt="SignalBridge Geo-Based Emergency Alerts and Verified Shelters desktop view"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
          <div className="mx-auto h-3 w-4/5 rounded-b-xl bg-slate-700" />
          <p className="mt-3 text-xs font-semibold text-sb-navy">
            Geo-Based Emergency Alerts & Shelters — zone-filtered advisories with IndexedDB offline cache.
          </p>
        </div>
      </div>
    </div>
  );
}
