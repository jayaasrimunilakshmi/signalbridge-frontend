import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-sb-navy">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-sb-text">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-sb-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
