import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  Compass,
  Droplets,
  HeartPulse,
  Home,
  LifeBuoy,
  Paperclip,
  Send,
  Shield,
  Utensils,
  WifiOff,
  HelpCircle,
} from 'lucide-react';
import { emergencyRequestFormSchema } from '../../validations/schemas';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { requestService } from '../../services/requestService';
import { saveOfflineRequest } from '../../offline/requestQueue';
import { DeviceRelayPanel } from '../../components/relay/DeviceRelayPanel';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

const CATEGORIES = [
  { id: 'rescue', icon: LifeBuoy },
  { id: 'medical', icon: HeartPulse },
  { id: 'police', icon: Shield },
  { id: 'water', icon: Droplets },
  { id: 'food', icon: Utensils },
  { id: 'shelter', icon: Home },
  { id: 'other', icon: HelpCircle },
];

export default function CreateRequest() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isOnline, refreshPendingCount, notifyOfflineSaved } = useNetwork();
  const toast = useToast();

  const [coords, setCoords] = useState(null);
  const [geoMessage, setGeoMessage] = useState('');
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentWarning, setAttachmentWarning] = useState('');
  const [createdRecord, setCreatedRecord] = useState(null);
  const [modeUsed, setModeUsed] = useState('');
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(emergencyRequestFormSchema),
    defaultValues: {
      category: 'water',
      description: '',
      approximateLocation: '',
    },
  });

  const selectedCategory = watch('category');

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('GPS geolocation is not supported on this browser.');
      return;
    }
    setGeoMessage('Detecting approximate coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        };
        setCoords(nextCoords);
        setGeoMessage(`Coordinates captured (${nextCoords.lat}, ${nextCoords.lng})`);
      },
      () => {
        setGeoMessage('Location permission denied. Enter landmark manually.');
      },
      { timeout: 6000 }
    );
  };

  const uploadAttachmentIfPresent = async (requestId) => {
    if (!attachmentFile) return;
    const presign = await requestService.presignAttachment(requestId, {
      fileName: attachmentFile.name,
      mimeType: attachmentFile.type,
      size: attachmentFile.size,
    });

    if (presign.storageProvider === 's3') {
      const uploadResp = await fetch(presign.uploadUrl, {
        method: 'PUT',
        headers: presign.headers || { 'Content-Type': attachmentFile.type },
        body: attachmentFile,
      });
      if (!uploadResp.ok) {
        throw new Error(`Attachment upload to S3 failed (HTTP ${uploadResp.status}).`);
      }
    } else {
      const arrayBuffer = await attachmentFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const chunks = [];
      for (let i = 0; i < bytes.byteLength; i += 0x8000) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
      }
      await requestService.uploadLocalAttachment(requestId, {
        key: presign.key,
        fileName: attachmentFile.name,
        mimeType: attachmentFile.type,
        base64Data: btoa(chunks.join('')),
      });
    }
  };

  const handleAttachmentChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setAttachmentFile(null);
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Unsupported attachment type. Please choose JPEG, PNG, WebP, or PDF.');
      e.target.value = '';
      setAttachmentFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Attachment exceeds the 5 MB size limit.');
      e.target.value = '';
      setAttachmentFile(null);
      return;
    }
    setError('');
    setAttachmentFile(file);
  };

  const saveLocally = async (values) => {
    const offlineRecord = await saveOfflineRequest({
      ...values,
      ...(coords ? { coordinates: coords } : {}),
    });
    await refreshPendingCount();
    await notifyOfflineSaved(offlineRecord);
    setCreatedRecord(offlineRecord);
    setModeUsed('offline');
    toast.success('Emergency request saved locally in IndexedDB (D2D relay ready).');
  };

  const onSubmitOnline = async (values) => {
    setError('');
    setAttachmentWarning('');
    if (!isOnline || !user) {
      await saveLocally(values);
      return;
    }

    try {
      const created = await requestService.create({
        ...values,
        ...(coords ? { coordinates: coords } : {}),
        offlineOrigin: false,
      });
      if (attachmentFile) {
        try {
          await uploadAttachmentIfPresent(created.requestId);
        } catch (uploadErr) {
          setAttachmentWarning(
            uploadErr?.response?.data?.message ||
              uploadErr?.message ||
              'Request was created, but attachment upload failed.'
          );
        }
      }
      setCreatedRecord(created);
      setModeUsed('online');
      toast.success('Emergency request submitted to coordinators.');
    } catch (err) {
      // If network drops mid-submit, safely fall back to IndexedDB
      if (!err.response) {
        await saveLocally(values);
      } else {
        setError(err?.response?.data?.message || t('errors.generic'));
      }
    }
  };

  const onSubmitOfflineExplicit = handleSubmit(async (values) => {
    setError('');
    await saveLocally(values);
  });

  if (createdRecord) {
    return (
      <div className="w-full space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-sb-success" />
            <div>
              <h1 className="text-xl font-extrabold text-emerald-950">
                {modeUsed === 'offline'
                  ? 'Emergency Request Saved Offline in IndexedDB'
                  : 'Emergency Request Submitted to Cloud'}
              </h1>
              <p className="mt-1 text-sm text-emerald-900">
                Request UUID: <code className="font-mono font-bold">{createdRecord.requestId}</code>
              </p>
              {modeUsed === 'offline' && (
                <p className="mt-1 text-xs text-emerald-800">
                  Saved safely in IndexedDB. Use the Device Relay controls below to forward over
                  Web Bluetooth, local browser peers, or a Shelter Gateway until internet returns.
                </p>
              )}
              {attachmentWarning && (
                <p className="mt-2 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-950">
                  {attachmentWarning}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setCreatedRecord(null);
                setAttachmentFile(null);
                setAttachmentWarning('');
              }}
              className="rounded-xl bg-sb-navy px-4 py-2 text-xs font-bold text-white"
            >
              Create Another Request
            </button>
            <Link
              to="/citizen/offline"
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-900"
            >
              View Offline Queue
            </Link>
            {user && (
              <Link
                to="/citizen/requests"
                className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-900"
              >
                My Cloud Requests
              </Link>
            )}
          </div>
        </div>

        <DeviceRelayPanel request={createdRecord} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      <ModuleContextBanner
        photoKey="floodCyclone"
        badge="Emergency Intake"
        title="Send One SOS — Automatic Multi-Channel Delivery"
        purpose="Submit your emergency once with category and landmark. Online, it notifies verified Police, Ambulance, Rescue, and Volunteers at once. Offline, it saves on your device for peer D2D relay and auto-sync."
        tamilSummary="இது எதற்கு: அவசர உதவியை ஒருமுறை பதிவு செய்தால் இணையம் இல்லாதபோதும் சேமிக்கப்பட்டு அருகிலுள்ள மீட்புக் குழுக்களுக்கு அனுப்பப்படும்."
        highlights={['Works Offline & Online', 'Routes to Multiple Responders', 'Zero Lost Requests']}
      />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold text-sb-navy">{t('citizen.createRequest')}</h1>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              isOnline && user
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            {!isOnline
              ? 'Offline Mode — Saves Locally + D2D Relay'
              : !user
              ? 'Guest Offline Mode — Saves Locally + D2D Relay'
              : 'Online Multi-Responder Dispatch Ready'}
          </span>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmitOnline)} className="mt-6 space-y-6" noValidate>
          {/* Category Selection */}
          <div>
            <label className="block text-sm font-bold text-sb-navy">
              {t('citizen.categoryLabel')}
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CATEGORIES.map(({ id, icon: Icon }) => {
                const active = selectedCategory === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setValue('category', id, { shouldValidate: true })}
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm font-semibold transition ${
                      active
                        ? 'border-sb-blue bg-blue-50 text-sb-navy ring-2 ring-sb-blue/25'
                        : 'border-slate-200 bg-white text-sb-muted hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-sb-blue' : 'text-slate-400'}`} />
                    <span>{t(`categories.${id}`)}</span>
                  </button>
                );
              })}
            </div>
            <input type="hidden" {...register('category')} />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-sb-navy">
              {t('citizen.descriptionLabel')}
            </label>
            <textarea
              rows={4}
              {...register('description')}
              placeholder={t('citizen.descriptionPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm focus:border-sb-blue focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>

          {/* Approximate Location */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-sm font-bold text-sb-navy">
                {t('citizen.locationLabel')}
              </label>
              <button
                type="button"
                onClick={detectLocation}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sb-blue hover:underline"
              >
                <Compass className="h-3.5 w-3.5" /> Capture GPS Coordinates
              </button>
            </div>
            <input
              type="text"
              {...register('approximateLocation')}
              placeholder={t('citizen.locationPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm focus:border-sb-blue focus:outline-none"
            />
            {geoMessage && <p className="mt-1 text-xs text-sb-muted">{geoMessage}</p>}
            {errors.approximateLocation && (
              <p className="mt-1 text-xs text-rose-600">{errors.approximateLocation.message}</p>
            )}
          </div>

          {/* Optional Attachment when online & authenticated */}
          {isOnline && user && (
            <div>
              <label className="block text-sm font-bold text-sb-navy">
                Optional Evidence Photo / Document (Max 5MB, JPEG/PNG/WebP/PDF)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-sb-muted hover:border-sb-blue">
                <Paperclip className="h-4 w-4 text-sb-blue" />
                <span>{attachmentFile ? attachmentFile.name : 'Choose a file to upload via S3 / storage'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleAttachmentChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            {isOnline && user && (
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sb-blue px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-600 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {isSubmitting ? t('common.loading') : t('citizen.submitOnlineBtn')}
              </button>
            )}

            <button
              type="button"
              onClick={onSubmitOfflineExplicit}
              disabled={isSubmitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-400 bg-sb-amber px-5 py-3.5 text-sm font-bold text-sb-navy transition hover:bg-amber-400 disabled:opacity-60"
            >
              <WifiOff className="h-4 w-4" />
              {t('citizen.saveOfflineBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
