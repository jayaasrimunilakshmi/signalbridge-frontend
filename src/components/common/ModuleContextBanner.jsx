import React from 'react';
import { HelpCircle, CheckCircle2 } from 'lucide-react';
import { PHOTO_CATALOG } from '../../utils/mediaCatalog';

/**
 * Unified, calm real-world visual explainer banner displayed inside operational modules
 * so citizens, responders, and coordinators immediately understand what each screen does.
 */
export function ModuleContextBanner({
  photoKey = 'controlRoom',
  badge = 'Module Guide',
  title,
  purpose,
  tamilSummary,
  highlights = [],
}) {
  const photo = PHOTO_CATALOG[photoKey] || PHOTO_CATALOG.controlRoom;

  return (
    <section
      aria-label={title || badge}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
    >
      <div className="grid items-stretch md:grid-cols-12">
        <div className="relative md:col-span-4 lg:col-span-3 min-h-[140px] bg-slate-900">
          <img
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full max-h-[210px] object-cover"
          />
          <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-xs">
            {photo.credit}
          </span>
        </div>

        <div className="flex flex-col justify-center gap-2 p-4 sm:p-5 md:col-span-8 lg:col-span-9">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sb-blue">
              <HelpCircle className="h-3 w-3" /> {badge}
            </span>
            {title && <h2 className="text-sm font-extrabold text-sb-navy sm:text-base">{title}</h2>}
          </div>

          {purpose && <p className="text-xs leading-relaxed text-sb-text sm:text-sm">{purpose}</p>}

          {tamilSummary && (
            <p className="text-xs font-medium text-sb-blue leading-relaxed">{tamilSummary}</p>
          )}

          {highlights.length > 0 && (
            <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-sb-muted">
              {highlights.map((tip) => (
                <span key={tip} className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-sb-success" />
                  {tip}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ModuleContextBanner;
