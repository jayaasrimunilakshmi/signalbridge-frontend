import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, MapPin } from 'lucide-react';
import api from '../../services/api';
import { requestService } from '../../services/requestService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { QRGeneratorPanel } from '../../components/qr/QRGeneratorPanel';
import { useLanguage } from '../../contexts/LanguageContext';

export default function RequestDetails() {
  const { requestId } = useParams();
  const { t } = useLanguage();
  const [reqDoc, setReqDoc] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    requestService
      .getById(requestId)
      .then(setReqDoc)
      .catch((err) => setError(err?.response?.data?.message || 'Unable to load request details.'));
  }, [requestId]);

  const handleDownloadAttachment = async (key) => {
    try {
      const info = await requestService.getAttachmentDownloadUrl(requestId, key);
      let targetUrl = info.url;
      if (targetUrl.startsWith('/api/') && /^https?:\/\//i.test(api.defaults.baseURL || '')) {
        const originBase = api.defaults.baseURL.replace(/\/api\/?$/, '');
        targetUrl = `${originBase}${targetUrl}`;
      }
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to open attachment.');
    }
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  if (!reqDoc) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />;
  }

  return (
    <div className="space-y-6">
      <Link
        to="/citizen/requests"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-sb-blue hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Requests
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-sb-navy px-3 py-1 text-xs font-bold text-white">
              {t(`categories.${reqDoc.category}`)}
            </span>
            <StatusBadge value={reqDoc.status} />
            <StatusBadge value={reqDoc.verifiedUrgency || 'unreviewed'} namespace="urgency" />
          </div>
          <span className="font-mono text-xs text-sb-muted">{reqDoc.requestId}</span>
        </div>

        <p className="mt-4 text-base text-sb-text">{reqDoc.description}</p>

        <div className="mt-4 flex items-center gap-1.5 text-sm text-sb-muted">
          <MapPin className="h-4 w-4 text-sb-blue" />
          <span>{reqDoc.approximateLocation}</span>
        </div>

        {reqDoc.verificationNotes && (
          <div className="mt-4 rounded-xl bg-blue-50 p-3 text-xs text-blue-900">
            <strong>Coordinator Note:</strong> {reqDoc.verificationNotes}
          </div>
        )}

        {reqDoc.attachments?.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase text-sb-muted">Protected Attachments</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {reqDoc.attachments.map((att) => (
                <button
                  key={att.key}
                  type="button"
                  onClick={() => handleDownloadAttachment(att.key)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-sb-navy hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> {att.fileName} ({att.storageProvider})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <QRGeneratorPanel request={reqDoc} />
    </div>
  );
}
