import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import { listOfflineRequests } from '../../offline/requestQueue';
import { QRGeneratorPanel } from '../../components/qr/QRGeneratorPanel';
import { EmptyState } from '../../components/common/EmptyState';

export default function QRGenerator() {
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    listOfflineRequests().then((data) => {
      setItems(data);
      if (data.length > 0) setSelectedId(data[0].requestId);
    });
  }, []);

  const selected = items.find((i) => i.requestId === selectedId) || null;

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sb-navy">Offline QR Code Generator</h1>
          <p className="text-sm text-sb-muted">
            Select a locally queued emergency request to display its compact QR relay code.
          </p>
        </div>
        <Link
          to="/citizen/create"
          className="rounded-xl bg-sb-blue px-4 py-2 text-xs font-bold text-white"
        >
          + New Offline Request
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={QrCode}
          title="No local requests to encode"
          description="Create an offline request first to generate its QR transfer code."
          action={
            <Link
              to="/citizen/create"
              className="rounded-xl bg-sb-amber px-4 py-2.5 text-xs font-bold text-sb-navy"
            >
              Create Request
            </Link>
          }
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <label className="block text-xs font-bold uppercase text-sb-muted">
              Choose Queued Request
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {items.map((item) => (
                <option key={item.requestId} value={item.requestId}>
                  [{item.category.toUpperCase()}] {item.approximateLocation} —{' '}
                  {item.description.slice(0, 50)}
                </option>
              ))}
            </select>
          </div>
          {selected && <QRGeneratorPanel request={selected} />}
        </>
      )}
    </div>
  );
}
