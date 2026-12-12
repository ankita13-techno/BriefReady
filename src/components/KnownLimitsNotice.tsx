import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { KNOWN_LIMITS_POINTS } from '../data/templates';

export function KnownLimitsNotice() {
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      aria-labelledby="known-limits-heading"
      className="print-clean-card rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3 text-xs text-slate-700"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          <h2 id="known-limits-heading" className="font-semibold text-slate-900">
            Known Limits &amp; Scope Safety
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="no-print inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70"
        >
          <span>{expanded ? 'Hide details' : 'Show details'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
          {KNOWN_LIMITS_POINTS.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
