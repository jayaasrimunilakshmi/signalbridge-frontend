import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { generateQrDataUrl } from '../../offline/qrService';

export function QRGeneratorPanel({ request }) {
  const [qrData, setQrData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [btStatus, setBtStatus] = useState('');
  const [showTechnical, setShowTechnical] = useState(false);

  useEffect(() => {
    let active = true;
    if (!request) return;
    generateQrDataUrl(request)
      .then((res) => {
        if (active) setQrData(res);
      })
      .catch(() => {
        if (active) setQrData(null);
      });
    return () => {
      active = false;
    };
  }, [request]);

  if (!request || !qrData) return null;

  const bluetoothSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.bluetooth) &&
    import.meta.env.VITE_ENABLE_BLUETOOTH_EXPERIMENTAL !== 'false';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrData.serialized);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleBluetoothAttempt = async () => {
    if (!navigator.bluetooth) {
      setBtStatus('Web Bluetooth is not supported in this browser. Use QR Code transfer instead.');
      return;
    }
    try {
      setBtStatus('Requesting nearby Bluetooth device...');
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
      });
      setBtStatus(
        `Device "${device.name || 'Unnamed'}" paired. Note: Browser Web Bluetooth cannot push unsolicited data without a matching GATT relay app—use QR scan as the guaranteed transfer method.`
      );
    } catch (err) {
      setBtStatus(`Bluetooth unavailable or cancelled (${err.message}). Use QR Code transfer.`);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sb-navy text-white">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-sb-navy">Offline Relay QR Code</h3>
            <p className="text-xs text-sb-muted">
              Versioned payload v{qrData.payload.v} • Zero PII or auth tokens
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" /> Verified Format
        </span>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
          <img
            src={qrData.dataUrl}
            alt={`SignalBridge emergency request QR code ${request.requestId}`}
            className="h-56 w-56 rounded-lg bg-white p-2 shadow-sm"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={qrData.dataUrl}
              download={`signalbridge-${request.requestId.slice(0, 8)}.png`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-2 text-xs font-semibold text-white hover:bg-sb-midnight"
            >
              <Download className="h-3.5 w-3.5" /> Download QR PNG
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-sb-text hover:bg-slate-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-sb-success" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied Payload' : 'Copy Payload'}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-sb-navy">
              Included in this QR Code
            </p>
            <ul className="mt-2 space-y-1 text-xs text-sb-text">
              <li>
                <strong>Category:</strong> <span className="capitalize">{qrData.payload.cat}</span>
              </li>
              <li>
                <strong>Location:</strong> {qrData.payload.loc}
              </li>
              <li>
                <strong>Need:</strong> {qrData.payload.desc}
              </li>
            </ul>
            <p className="mt-2.5 text-[11px] text-sb-success font-medium">
              Personal emails, phone numbers, and login tokens are never included.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Physical Relay Required:</strong> Show this QR code to a nearby volunteer or
            citizen who has or will reach internet connectivity so they can scan and sync it to
            SignalBridge.
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowTechnical((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sb-muted hover:text-sb-navy"
            >
              {showTechnical ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showTechnical ? 'Hide Technical Details' : 'Show Technical Details'}
            </button>
            {showTechnical && (
              <pre className="mt-2 max-h-44 overflow-auto rounded-xl bg-sb-midnight p-3 text-xs text-sky-200 font-mono">
                {JSON.stringify(qrData.payload, null, 2)}
              </pre>
            )}
          </div>

          {bluetoothSupported && (
            <div>
              <button
                type="button"
                onClick={handleBluetoothAttempt}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-sb-blue hover:bg-blue-100"
              >
                <Bluetooth className="h-3.5 w-3.5" /> Check Experimental Web Bluetooth
              </button>
              {btStatus && <p className="mt-1.5 text-xs text-sb-muted">{btStatus}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
