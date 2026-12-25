import React, { useCallback, useEffect, useState } from 'react';
import { BrainCircuit, CheckCircle2, ClipboardList, Search, WifiOff, XCircle } from 'lucide-react';
import { requestService } from '../../services/requestService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CardListSkeleton } from '../../components/common/DashboardPrimitives';
import { ModuleContextBanner } from '../../components/common/ModuleContextBanner';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';

export default function RequestManagement() {
  const { t } = useLanguage();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiResult, setAiResult] = useState(null);
  const [urgencyDraft, setUrgencyDraft] = useState({});
  const [notesDraft, setNotesDraft] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await requestService.list({
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(search ? { search } : {}),
        limit: 50,
      });
      setRequests(data?.items || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to load emergency requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAiAnalyze = async (req) => {
    try {
      const analysis = await requestService.runAiAnalysis({
        requestId: req.requestId,
        category: req.category,
        description: req.description,
        approximateLocation: req.approximateLocation,
      });
      setAiResult({ requestId: req.requestId, ...analysis });
      toast.info(`AI advisory ready (${analysis.level.toUpperCase()}).`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'AI triage request failed.');
    }
  };

  const handleVerify = async (req, nextStatus) => {
    const chosenUrgency =
      urgencyDraft[req.requestId] || req.urgencySuggestion?.level || 'medium';
    try {
      await requestService.verify(req.requestId, {
        status: nextStatus,
        verifiedUrgency: chosenUrgency,
        verificationNotes: notesDraft[req.requestId] || '',
      });
      toast.success(`Request marked ${nextStatus} (${chosenUrgency}).`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to update request verification.');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleContextBanner
        photoKey="ambulanceStaging"
        badge="Emergency Verification"
        title="Verify Urgency, Spot Duplicates & Prepare Dispatch"
        purpose="Review incoming citizen and D2D SOS calls, run explainable AI triage checks, set confirmed urgency (Critical/High/Medium/Low), and approve requests for responder dispatch."
        tamilSummary="இது எதற்கு: வரும் அவசர கோரிக்கைகளின் உண்மைத் தன்மையையும் அவசர நிலையையும் சரிபார்த்து அனுப்ப."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">Request Verification & AI Triage</h1>
          <p className="text-sm text-sb-muted">
            Review incoming requests, inspect AI advisory suggestions & duplicates, and confirm urgency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search location or description..."
              className="rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {aiResult && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-sm text-indigo-950">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold">
              <BrainCircuit className="h-5 w-5 text-indigo-600" /> AI Advisory Triage (Requires Coordinator Review)
            </span>
            <button
              type="button"
              onClick={() => setAiResult(null)}
              className="text-xs font-semibold text-indigo-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
          <p className="mt-2">
            <strong>Suggested Urgency:</strong> {aiResult.level.toUpperCase()} ({Math.round(aiResult.confidence * 100)}% confidence, provider: {aiResult.provider})
          </p>
          <p className="mt-1">
            <strong>Summary:</strong> {aiResult.summary}
          </p>
          <p className="mt-1 text-xs text-indigo-800">{aiResult.reasoning}</p>
          {aiResult.suggestedResources?.length > 0 && (
            <p className="mt-1 text-xs">
              <strong>Suggested Resources:</strong> {aiResult.suggestedResources.join(', ')}
            </p>
          )}
          {aiResult.potentialDuplicates?.length > 0 ? (
            <div className="mt-2 rounded-lg bg-amber-100/80 p-2 text-xs text-amber-950">
              <strong>Potential Duplicate(s) Detected:</strong>{' '}
              {aiResult.potentialDuplicates
                .map((d) => `${d.requestId.slice(0, 8)} (${Math.round(d.similarityScore * 100)}% match at ${d.approximateLocation})`)
                .join(' • ')}
            </div>
          ) : (
            <p className="mt-1 text-xs text-emerald-700">No recent duplicate requests detected.</p>
          )}
        </div>
      )}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching emergency requests"
          description="Try clearing filters or wait for incoming citizen/D2D relay requests."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.requestId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-sb-navy px-2.5 py-1 text-xs font-bold text-white">
                    {t(`categories.${req.category}`)}
                  </span>
                  <StatusBadge value={req.status} />
                  {req.incidentState && (
                    <StatusBadge value={req.incidentState} namespace="incidentStates" />
                  )}
                  <StatusBadge value={req.verifiedUrgency || 'unreviewed'} namespace="urgency" />
                  {req.offlineOrigin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <WifiOff className="h-3 w-3" /> Offline/D2D
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-sb-muted">{req.requestId}</span>
              </div>

              <p className="mt-3 text-sm text-sb-text">{req.description}</p>
              <p className="mt-1 text-xs text-sb-muted">
                Location: <strong>{req.approximateLocation}</strong> • Reported by:{' '}
                {req.createdBy?.name || 'Offline D2D Relay'}
                {req.primaryResponderRole && ` • Assigned Unit: ${req.primaryResponderRole.toUpperCase()}`}
              </p>

              {req.urgencySuggestion?.level && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-sb-muted">
                  <strong className="text-sb-navy">AI Advisory Suggestion:</strong>{' '}
                  {req.urgencySuggestion.level.toUpperCase()} • {req.urgencySuggestion.summary}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleAiAnalyze(req)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  <BrainCircuit className="h-3.5 w-3.5" /> Run AI & Duplicate Check
                </button>

                <select
                  value={
                    urgencyDraft[req.requestId] ??
                    (req.verifiedUrgency !== 'unreviewed'
                      ? req.verifiedUrgency
                      : req.urgencySuggestion?.level || 'medium')
                  }
                  onChange={(e) =>
                    setUrgencyDraft({ ...urgencyDraft, [req.requestId]: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  aria-label="Confirmed urgency level"
                >
                  <option value="low">Urgency: Low</option>
                  <option value="medium">Urgency: Medium</option>
                  <option value="high">Urgency: High</option>
                  <option value="critical">Urgency: Critical</option>
                </select>

                <input
                  type="text"
                  placeholder="Verification note (optional)"
                  value={notesDraft[req.requestId] || ''}
                  onChange={(e) =>
                    setNotesDraft({ ...notesDraft, [req.requestId]: e.target.value })
                  }
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />

                <button
                  type="button"
                  onClick={() => handleVerify(req, 'verified')}
                  className="inline-flex items-center gap-1 rounded-lg bg-sb-success px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(req, 'rejected')}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
