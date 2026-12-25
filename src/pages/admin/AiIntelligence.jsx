import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { requestService } from '../../services/requestService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useToast } from '../../contexts/ToastContext';

export default function AiIntelligence() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [selectedReq, setSelectedReq] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [customDesc, setCustomDesc] = useState('');
  const [customLoc, setCustomLoc] = useState('');
  const [customCat, setCustomCat] = useState('medical');
  const [confirmedUrgency, setConfirmedUrgency] = useState('high');
  const [actionMsg, setActionMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await requestService.getAiOverview();
      setOverview(data);
      setSelectedReq((prev) => prev || data?.queue?.[0] || null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load AI intelligence overview.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runAnalysisForRequest = async (req) => {
    setSelectedReq(req);
    setAnalyzing(true);
    setActionMsg('');
    setError('');
    try {
      const res = await requestService.runAiAnalysis({
        requestId: req.requestId,
        category: req.category,
        description: req.description,
        approximateLocation: req.approximateLocation,
      });
      setAnalysis(res);
      setConfirmedUrgency(res.level || 'medium');
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to analyze emergency request.');
    } finally {
      setAnalyzing(false);
    }
  };

  const runAdHocAnalysis = async (e) => {
    e.preventDefault();
    if (customDesc.trim().length < 5) return;
    setSelectedReq(null);
    setAnalyzing(true);
    setActionMsg('');
    setError('');
    try {
      const res = await requestService.runAiAnalysis({
        category: customCat,
        description: customDesc.trim(),
        approximateLocation: customLoc.trim() || 'General Zone',
      });
      setAnalysis(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to run ad-hoc AI analysis.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCoordinatorDecision = async (status) => {
    if (!selectedReq) return;
    setError('');
    try {
      await requestService.verify(selectedReq.requestId, {
        status,
        verifiedUrgency: confirmedUrgency,
        verificationNotes: `Coordinator confirmed after AI advisory (${analysis?.provider || 'rule-based'}).`,
      });
      const okMsg = `Request ${selectedReq.requestId.slice(0, 8)} marked ${status} (${confirmedUrgency}).`;
      setActionMsg(okMsg);
      toast.success(okMsg);
      await load();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to save coordinator verification.';
      setError(msg);
      toast.error(msg);
    }
  };

  const pStatus = overview?.providerStatus || {};

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="ambulanceStaging"
        badge="Human-in-the-Loop Triage"
        title="Explainable AI Priority Scoring & Duplicate Detection"
        purpose="Uses Amazon Bedrock (or English/Tamil rule fallback) to suggest medical/rescue urgency and identify duplicate SOS reports—while coordinators always make final dispatch decisions."
        tamilSummary="இது எதற்கு: தமிழ் மற்றும் ஆங்கில அவசர செய்திகளின் தீவிரத்தை AI உதவியுடன் மதிப்பிட."
      />
      <div className="rounded-2xl bg-sb-navy p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sb-sky">
              <BrainCircuit className="h-3.5 w-3.5" /> Explainable AI Triage Engine
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">AI Emergency Intelligence</h1>
            <p className="mt-1 text-sm text-slate-300">
              Active Engine:{' '}
              <code className="rounded bg-white/10 px-2 py-0.5 font-mono text-sb-sky">
                {pStatus.activeProvider || 'Loading...'}
              </code>
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-200 max-w-sm">
            <strong className="block text-amber-100">Human-in-the-Loop Policy</strong>
            {pStatus.advisoryOnlyPolicy ||
              'AI suggestions never auto-approve, reject, or dispatch requests.'}
          </div>
        </div>
      </div>

      {/* Priority & Shortage Overview */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sb-muted">
            Open Queue AI Priority Distribution
          </h2>
          <div className="mt-3 grid grid-cols-4 gap-3 text-center">
            {['critical', 'high', 'medium', 'low'].map((lvl) => (
              <div key={lvl} className="rounded-xl bg-sb-bg p-3">
                <p className="text-xl font-extrabold text-sb-navy">
                  {overview?.priorityBreakdown?.[lvl] ?? 0}
                </p>
                <p className="text-xs font-semibold capitalize text-sb-muted">{lvl}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sb-muted">
            Category Supply Shortage Signals
          </h2>
          <div className="mt-3 space-y-2">
            {(overview?.shortageOverview || []).map((s) => (
              <div
                key={s.category}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs ${
                  s.severity === 'critical'
                    ? 'bg-rose-50 text-rose-900'
                    : s.severity === 'warning'
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-emerald-50 text-emerald-900'
                }`}
              >
                <span className="font-bold uppercase">{s.category}</span>
                <span className="truncate">{s.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Triage Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Queue */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-sb-navy">
            Requests Pending Triage ({overview?.queue?.length || 0})
          </h2>
          <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
            {(overview?.queue || []).map((req) => (
              <button
                key={req.requestId}
                type="button"
                onClick={() => runAnalysisForRequest(req)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedReq?.requestId === req.requestId
                    ? 'border-sb-blue bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-sb-navy">{req.category}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge value={req.status} />
                    <StatusBadge value={req.urgencySuggestion?.level || 'medium'} namespace="urgency" />
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-sb-text">{req.description}</p>
                <p className="mt-1 text-xs text-sb-muted">{req.approximateLocation}</p>
              </button>
            ))}
          </div>

          {/* Ad-Hoc Triage Simulator */}
          <form
            onSubmit={runAdHocAnalysis}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card space-y-3"
          >
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-sb-navy">
              <Sparkles className="h-4 w-4 text-sb-blue" /> Test Ad-Hoc Description Analysis
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={customCat}
                onChange={(e) => setCustomCat(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="medical">Medical</option>
                <option value="water">Water</option>
                <option value="food">Food</option>
                <option value="shelter">Shelter</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                value={customLoc}
                onChange={(e) => setCustomLoc(e.target.value)}
                placeholder="Approximate location"
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <textarea
              rows={2}
              required
              minLength={5}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Enter sample emergency description to classify..."
              className="w-full rounded-lg border border-slate-300 p-2 text-xs"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="w-full rounded-xl bg-sb-navy py-2 text-xs font-bold text-white hover:bg-sb-midnight"
            >
              {analyzing ? 'Analyzing...' : 'Run Explainable AI Analysis'}
            </button>
          </form>
        </div>

        {/* Explainable AI Recommendation Panel */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-bold text-sb-navy">
              <Cpu className="h-5 w-5 text-sb-blue" /> Explainable Recommendation Breakdown
            </h2>

            {actionMsg && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {actionMsg}
              </div>
            )}

            {!analysis ? (
              <p className="mt-6 text-sm text-sb-muted">
                Select any request on the left or run an ad-hoc analysis to view priority
                reasoning, confidence score, duplicate matches, and shortage warnings.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sb-bg p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase text-sb-muted">Suggested Priority</p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge value={analysis.level} namespace="urgency" />
                      <span className="text-xs font-bold text-sb-navy">
                        Confidence: {Math.round((analysis.confidence || 0) * 100)}%
                      </span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-mono text-sb-muted border border-slate-200">
                    Provider: {analysis.provider}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-sb-muted">Executive Summary</h3>
                  <p className="mt-1 text-sm text-sb-text">{analysis.summary}</p>
                  <p className="mt-1 text-xs text-sb-muted">{analysis.reasoning}</p>
                </div>

                {analysis.explanationFactors?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase text-sb-muted">
                      Why This Priority Was Suggested
                    </h3>
                    <div className="mt-2 space-y-2">
                      {analysis.explanationFactors.map((f, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <strong className="text-sb-navy">{f.signal}:</strong>{' '}
                          <span className="text-sb-muted">{f.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-bold uppercase text-sb-muted">
                    Recommended Resource Categories
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(analysis.suggestedResources || []).map((r) => (
                      <span
                        key={r}
                        className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-sb-blue"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                {analysis.shortageWarning && (
                  <div
                    className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                      analysis.shortageWarning.hasShortage
                        ? 'border-amber-200 bg-amber-50 text-amber-950'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{analysis.shortageWarning.message}</span>
                  </div>
                )}

                {analysis.potentialDuplicates?.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-950">
                    <strong className="flex items-center gap-1">
                      <ShieldAlert className="h-4 w-4" /> Potential Duplicate Requests Detected:
                    </strong>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1">
                      {analysis.potentialDuplicates.map((d) => (
                        <li key={d.requestId}>
                          <code>{d.requestId.slice(0, 8)}</code> ({d.category} •{' '}
                          {d.approximateLocation}) — {Math.round(d.similarityScore * 100)}% match
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedReq && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    <select
                      value={confirmedUrgency}
                      onChange={(e) => setConfirmedUrgency(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="low">Confirm: Low</option>
                      <option value="medium">Confirm: Medium</option>
                      <option value="high">Confirm: High</option>
                      <option value="critical">Confirm: Critical</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleCoordinatorDecision('verified')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sb-success px-4 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Coordinator Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCoordinatorDecision('rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700"
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
