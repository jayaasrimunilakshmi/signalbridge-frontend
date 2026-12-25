import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileUp,
  RefreshCw,
  ScanLine,
  StopCircle,
} from 'lucide-react';
import { importQrRequest } from '../../offline/requestQueue';
import { useNetwork } from '../../contexts/NetworkContext';
import { useAuth } from '../../contexts/AuthContext';

export function QRScannerPanel({ onImported }) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const scannerElementId = `sb-qr-cam-${rawId}`;
  const fileScannerElementId = `sb-qr-file-${rawId}`;

  const html5QrRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualText, setManualText] = useState('');
  const [feedback, setFeedback] = useState(null);
  const { isOnline, syncing, triggerSync, refreshPendingCount } = useNetwork();
  const { user } = useAuth();

  const stopCamera = async () => {
    if (html5QrRef.current) {
      try {
        if (html5QrRef.current.isScanning) {
          await html5QrRef.current.stop();
        }
        await html5QrRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      html5QrRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleDecodedPayload = async (decodedText) => {
    try {
      const result = await importQrRequest(decodedText);
      await refreshPendingCount();

      if (result.status === 'duplicate') {
        setFeedback({
          type: 'info',
          message: `Duplicate prevented: Request ${result.record.requestId.slice(0, 8)}... is already stored on this device.`,
          record: result.record,
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Imported offline QR request (${result.record.category}) to local queue.`,
          record: result.record,
        });
      }
      if (onImported) onImported(result);
      return true;
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Invalid QR payload.',
      });
      return false;
    }
  };

  const startCamera = async () => {
    setFeedback(null);
    await stopCamera();
    try {
      const instance = new Html5Qrcode(scannerElementId);
      html5QrRef.current = instance;
      setScanning(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopCamera();
          await handleDecodedPayload(decodedText);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setFeedback({
        type: 'error',
        message:
          'Unable to access camera. Check browser permissions, upload a QR image, or use Manual Payload Import below.',
      });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    await stopCamera();
    const instance = new Html5Qrcode(fileScannerElementId);
    try {
      const decoded = await instance.scanFile(file, false);
      await handleDecodedPayload(decoded);
    } catch {
      setFeedback({
        type: 'error',
        message: 'Could not detect a valid SignalBridge QR code in the selected image.',
      });
    } finally {
      try {
        await instance.clear();
      } catch {
        // Ignore clear errors when no scan rendered
      }
      e.target.value = '';
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const trimmed = manualText.trim();
    if (!trimmed) {
      setFeedback({
        type: 'error',
        message: 'Please paste a copied SignalBridge QR payload before importing.',
      });
      return;
    }
    const ok = await handleDecodedPayload(trimmed);
    if (ok) {
      setManualText('');
    }
  };

  const handleSyncNow = async () => {
    const res = await triggerSync();
    if (res?.summary) {
      setFeedback({
        type: 'success',
        message: `Cloud sync complete: ${res.summary.synced} synced, ${res.summary.duplicate} duplicate(s), ${res.summary.conflict} conflict(s).`,
      });
      if (onImported) onImported(res);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sb-blue text-white">
            <ScanLine className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-sb-navy">Scan & Import Offline QR Request</h3>
            <p className="text-xs text-sb-muted">
              Validates checksum, prevents duplicates, and queues for cloud sync.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!scanning ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sb-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-600"
            >
              <Camera className="h-4 w-4" /> Start Camera Scan
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <StopCircle className="h-4 w-4" /> Stop Camera
            </button>
          )}

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-sb-text hover:bg-slate-50">
            <FileUp className="h-4 w-4" /> Scan QR Image
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      <div className="mt-4">
        <div
          id={scannerElementId}
          className={`overflow-hidden rounded-xl border border-slate-200 bg-slate-900 ${
            scanning ? 'min-h-[260px]' : 'hidden'
          }`}
        />
        <div id={fileScannerElementId} className="hidden" />
      </div>

      {feedback && (
        <div
          className={`mt-4 flex flex-col gap-2 rounded-xl border p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : feedback.type === 'info'
              ? 'border-blue-200 bg-blue-50 text-blue-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>

          {feedback.type !== 'error' && isOnline && user && (
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sb-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-sb-midnight disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Now to Cloud'}
            </button>
          )}
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sb-muted hover:text-sb-navy"
        >
          {showManual ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showManual
            ? 'Hide Manual Payload Import'
            : 'Camera unavailable? Paste copied QR payload manually'}
        </button>

        {showManual && (
          <form onSubmit={handleManualSubmit} className="mt-3 space-y-2">
            <p className="text-xs text-sb-muted">
              Use the <strong>Copy Payload</strong> button on the Offline QR Generator and paste the text below.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <textarea
                rows={2}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Paste copied SignalBridge QR payload here..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:border-sb-blue focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-sb-navy px-4 py-2.5 text-xs font-semibold text-white hover:bg-sb-midnight"
              >
                Import Payload
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
