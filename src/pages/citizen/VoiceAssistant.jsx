import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Compass,
  Mic,
  MicOff,
  Send,
  Volume2,
  WifiOff,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { extractStructuredVoiceRequest } from '../../features/voice-assistant/voiceParser';
import { requestService } from '../../services/requestService';
import { saveOfflineRequest } from '../../offline/requestQueue';
import { DeviceRelayPanel } from '../../components/relay/DeviceRelayPanel';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';

export default function VoiceAssistant() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { isOnline, refreshPendingCount, notifyOfflineSaved } = useNetwork();

  const [voiceLang, setVoiceLang] = useState(language === 'ta' ? 'ta-IN' : 'en-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [category, setCategory] = useState('water');
  const [description, setDescription] = useState('');
  const [approximateLocation, setApproximateLocation] = useState('');
  const [coords, setCoords] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [createdRecord, setCreatedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const recognitionRef = useRef(null);

  const speechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const speechSynthesisSupported =
    typeof window !== 'undefined' && Boolean(window.speechSynthesis);

  useEffect(() => {
    setVoiceLang(language === 'ta' ? 'ta-IN' : 'en-IN');
  }, [language]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (speechSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSynthesisSupported]);

  const speakText = (text) => {
    if (!speechSynthesisSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  };

  const speakInstructions = () => {
    const prompt =
      voiceLang === 'ta-IN'
        ? 'மைக்ரோஃபோன் பொத்தானை அழுத்தி உங்கள் அவசர தேவையையும் இடத்தையும் தெளிவாகப் பேசுங்கள். பிறகு கீழே உள்ள விவரங்களைச் சரிபார்த்து சமர்ப்பிக்கவும்.'
        : 'Press the large microphone button and clearly speak what help you need and your approximate location. Review the details below before submitting.';
    speakText(prompt);
  };

  const handleApplyTranscript = (raw) => {
    setTranscript(raw);
    const extracted = extractStructuredVoiceRequest(raw, approximateLocation);
    setCategory(extracted.category);
    setDescription(extracted.description);
    if (extracted.approximateLocation) {
      setApproximateLocation(extracted.approximateLocation);
    }
  };

  const toggleListening = () => {
    setErrorMsg('');
    if (!speechRecognitionSupported) {
      setErrorMsg(
        'Browser speech recognition is not supported here. You can still type your request below and save it offline or online.'
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.continuous = false;
    rec.interimResults = true;

    rec.onstart = () => {
      setListening(true);
      setStatusMsg(voiceLang === 'ta-IN' ? 'கேட்கிறது... பேசுங்கள்' : 'Listening... Speak now');
    };

    rec.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript + ' ';
      }
      handleApplyTranscript(combined.trim());
    };

    rec.onerror = (event) => {
      setListening(false);
      setStatusMsg('');
      setErrorMsg(
        `Microphone error (${event.error}). Check mic permission or type your request below.`
      );
    };

    rec.onend = () => {
      setListening(false);
      setStatusMsg('');
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const captureLocationWithConsent = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Location GPS is unavailable on this browser.');
      return;
    }
    setStatusMsg('Capturing approximate location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        };
        setCoords(c);
        if (!approximateLocation.trim()) {
          setApproximateLocation(`GPS Zone (${c.lat}, ${c.lng})`);
        }
        setStatusMsg(`Location captured (${c.lat}, ${c.lng})`);
      },
      () => {
        setStatusMsg('');
        setErrorMsg('Location permission declined. Please type your landmark below.');
      },
      { timeout: 6000 }
    );
  };

  const submitRequest = async (forceOffline = false) => {
    setErrorMsg('');
    if (description.trim().length < 5) {
      setErrorMsg(t('validation.descriptionMin'));
      return;
    }
    if (approximateLocation.trim().length < 2) {
      setErrorMsg(t('validation.locationMin'));
      return;
    }

    setSubmitting(true);
    try {
      let saved;
      if (forceOffline || !isOnline || !user) {
        saved = await saveOfflineRequest({
          category,
          description,
          approximateLocation,
          ...(coords ? { coordinates: coords } : {}),
        });
        await refreshPendingCount();
        await notifyOfflineSaved(saved);
      } else {
        saved = await requestService.create({
          category,
          description,
          approximateLocation,
          ...(coords ? { coordinates: coords } : {}),
          offlineOrigin: false,
        });
      }
      setCreatedRecord(saved);
      speakText(
        voiceLang === 'ta-IN'
          ? 'உங்கள் அவசர கோரிக்கை வெற்றிகரமாக பதிவு செய்யப்பட்டது.'
          : 'Your emergency request has been saved successfully.'
      );
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Unable to save request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdRecord) {
    return (
      <div className="w-full space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-sb-success" />
            <div>
              <h1 className="text-xl font-extrabold text-emerald-950">
                Voice Emergency Request Saved
              </h1>
              <p className="text-sm text-emerald-900">
                ID: <code className="font-mono font-bold">{createdRecord.requestId}</code>
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setCreatedRecord(null);
                setTranscript('');
                setDescription('');
              }}
              className="rounded-xl bg-sb-navy px-4 py-2.5 text-xs font-bold text-white"
            >
              Create Another Voice Request
            </button>
            <Link
              to="/citizen/relay-network"
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-emerald-900"
            >
              Open Relay Network
            </Link>
          </div>
        </div>
        <DeviceRelayPanel request={createdRecord} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <ModuleContextBanner
        photoKey="volunteersSupplies"
        badge="Voice Accessibility"
        title="Speak in Tamil or English During Emergencies"
        purpose="Designed for injured, elderly, or stressed citizens in low light: tap the microphone or type briefly in Tamil or English, and SignalBridge extracts category, urgency keywords, and location automatically."
        tamilSummary="இது எதற்கு: தமிழ் அல்லது ஆங்கிலத்தில் பேசினாலே அவசர வகை மற்றும் இடத்தைத் தானாகப் பிரித்தெடுத்து உதவி கோரிக்கையாக மாற்றும்."
        highlights={['Tamil (தமிழ்) & English Speech', 'Audio Voice Instructions', 'Works Offline Once Loaded']}
      />
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">
              {voiceLang === 'ta-IN'
                ? 'தமிழ் & ஆங்கில குரல் உதவி மையம்'
                : 'Tamil & English Voice Emergency Assistant'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Speak naturally in Tamil or English, review the extracted request, and save online or offline.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setVoiceLang('en-IN');
                setLanguage('en');
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                voiceLang === 'en-IN' ? 'bg-sb-blue text-white' : 'bg-white/10 text-slate-200'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => {
                setVoiceLang('ta-IN');
                setLanguage('ta');
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                voiceLang === 'ta-IN' ? 'bg-sb-blue text-white' : 'bg-white/10 text-slate-200'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        {/* Large Accessible Voice Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={toggleListening}
            className={`flex items-center gap-3 rounded-2xl px-6 py-4 text-base font-extrabold shadow-lg transition ${
              listening
                ? 'bg-sb-red text-white animate-pulse'
                : 'bg-sb-amber text-sb-navy hover:bg-amber-400'
            }`}
          >
            {listening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            <span>
              {listening
                ? voiceLang === 'ta-IN'
                  ? 'நிறுத்தவும்'
                  : 'Stop Listening'
                : voiceLang === 'ta-IN'
                ? 'பேசத் தொடங்கவும்'
                : 'Tap & Speak Help Need'}
            </span>
          </button>

          {speechSynthesisSupported && (
            <button
              type="button"
              onClick={speakInstructions}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-sm font-bold text-white hover:bg-white/20"
            >
              <Volume2 className="h-5 w-5 text-sb-sky" />
              {voiceLang === 'ta-IN' ? 'வழிகாட்டலைக் கேட்கவும்' : 'Listen to Instructions'}
            </button>
          )}
        </div>

        {statusMsg && <p className="mt-3 text-sm font-semibold text-sb-sky">{statusMsg}</p>}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Review & Edit Extracted Request */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-sb-navy">Review Before Submitting</h2>
          <span className="text-xs text-sb-muted">
            {speechRecognitionSupported
              ? 'Browser Speech Ready (Offline text fallback always active)'
              : 'Text Entry Mode (Voice API unsupported in this browser)'}
          </span>
        </div>

        <div>
          <label className="block text-sm font-bold text-sb-navy">Spoken / Typed Message</label>
          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => handleApplyTranscript(e.target.value)}
            placeholder={
              voiceLang === 'ta-IN'
                ? 'எ.கா: வேளச்சேரியில் 5 பேருக்கு குடிநீர் மற்றும் மருந்து தேவை'
                : 'e.g., Need drinking water and medicine for 5 people near Velachery school'
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-base"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-bold text-sb-navy">Detected Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-semibold"
            >
              <option value="rescue">{t('categories.rescue')}</option>
              <option value="police">{t('categories.police')}</option>
              <option value="food">{t('categories.food')}</option>
              <option value="water">{t('categories.water')}</option>
              <option value="shelter">{t('categories.shelter')}</option>
              <option value="medical">{t('categories.medical')}</option>
              <option value="other">{t('categories.other')}</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-bold text-sb-navy">Location</label>
              <button
                type="button"
                onClick={captureLocationWithConsent}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sb-blue hover:underline"
              >
                <Compass className="h-3.5 w-3.5" /> Use GPS (With Consent)
              </button>
            </div>
            <input
              type="text"
              value={approximateLocation}
              onChange={(e) => setApproximateLocation(e.target.value)}
              placeholder="Ward / Street / Landmark"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-sb-navy">Final Request Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          {isOnline && user && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitRequest(false)}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sb-blue px-5 py-4 text-sm font-bold text-white hover:bg-blue-600"
            >
              <Send className="h-4 w-4" /> Submit Online Now
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitRequest(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sb-amber px-5 py-4 text-sm font-bold text-sb-navy hover:bg-amber-400"
          >
            <WifiOff className="h-4 w-4" /> Save Locally Offline (Auto-Sync &amp; D2D)
          </button>
        </div>
      </div>
    </div>
  );
}
