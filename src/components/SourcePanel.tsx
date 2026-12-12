import { CheckCircle2, CircleDashed, Highlighter, LockOpen, ShieldAlert } from 'lucide-react';
import { DECISION_MAP_DEFINITIONS } from '../data/templates';
import { verifyVerbatimQuote } from '../engine/quoteVerifier';
import type { AnalysisItem, BriefCategory } from '../engine/types';

interface SourcePanelProps {
  analyzedText: string;
  lockedQuote: string | null;
  onUnlockQuote: () => void;
  items: AnalysisItem[];
  activeCategoryFilter: BriefCategory | 'All';
  onSelectCategoryFilter: (cat: BriefCategory | 'All') => void;
  isMasked: boolean;
  modeUsed: 'local-rules' | 'ai-verified' | 'ai-fallback-local';
  fallbackNotice?: string;
}

export function SourcePanel({
  analyzedText,
  lockedQuote,
  onUnlockQuote,
  items,
  activeCategoryFilter,
  onSelectCategoryFilter,
  isMasked,
  modeUsed,
  fallbackNotice,
}: SourcePanelProps) {
  const quoteCheck = lockedQuote ? verifyVerbatimQuote(lockedQuote, analyzedText) : null;

  const confirmedCategories = new Set(
    items.filter((i) => i.label === 'Confirmed').map((i) => i.category),
  );
  const settledCount = DECISION_MAP_DEFINITIONS.filter((d) =>
    confirmedCategories.has(d.category),
  ).length;

  const renderHighlightedText = () => {
    if (!quoteCheck || !quoteCheck.verified) {
      return <span>{analyzedText}</span>;
    }
    const before = analyzedText.slice(0, quoteCheck.start);
    const match = analyzedText.slice(quoteCheck.start, quoteCheck.end);
    const after = analyzedText.slice(quoteCheck.end);
    return (
      <>
        <span>{before}</span>
        <mark className="quote-lock-active rounded-sm bg-amber-200/90 px-1 py-0.5 font-medium text-slate-950 ring-2 ring-amber-500">
          {match}
        </mark>
        <span>{after}</span>
      </>
    );
  };

  return (
    <aside className="space-y-4 lg:sticky lg:top-4">
      {/* Read-only Source Request with Quote Lock */}
      <div className="print-clean-card rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Original Client Message</h2>
            {isMasked && (
              <span className="rounded-full border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                PII Masked
              </span>
            )}
          </div>

          {lockedQuote && (
            <button
              type="button"
              onClick={onUnlockQuote}
              className="no-print inline-flex items-center gap-1 rounded-full border border-amber-500/60 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-950 hover:bg-amber-100"
            >
              <LockOpen className="h-3 w-3" aria-hidden="true" />
              <span>Clear Quote Lock</span>
            </button>
          )}
        </div>

        <div
          aria-label="Read-only original client message"
          className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800"
        >
          {renderHighlightedText()}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Highlighter className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            Click any quote pill on the right to lock &amp; highlight it here.
          </span>
          <span className="font-medium text-slate-600">
            {modeUsed === 'ai-verified'
              ? 'AI + Rule Layer (Quote-Verified)'
              : 'Local Deterministic Rules'}
          </span>
        </div>

        {fallbackNotice && (
          <p className="no-print mt-2 flex items-start gap-1.5 rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] text-slate-700">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span>{fallbackNotice}</span>
          </p>
        )}
      </div>

      {/* Decision Map */}
      <div className="print-clean-card print-break-avoid rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Decision Map</h2>
            <p className="text-[11px] text-slate-500">
              Settled vs. unsettled brief areas (count, not an opaque score)
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-900">
            {settledCount} / {DECISION_MAP_DEFINITIONS.length} settled
          </span>
        </div>

        <ul className="mt-3 space-y-1.5">
          {DECISION_MAP_DEFINITIONS.map((entry) => {
            const isSettled = confirmedCategories.has(entry.category);
            const isSelected = activeCategoryFilter === entry.category;
            return (
              <li key={entry.category}>
                <button
                  type="button"
                  onClick={() =>
                    onSelectCategoryFilter(isSelected ? 'All' : entry.category)
                  }
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/70'
                      : 'border-slate-200/80 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isSettled ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <CircleDashed
                        className="h-4 w-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <div className="truncate">
                      <span className="font-medium text-slate-900">{entry.shortLabel}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isSettled
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isSettled ? 'Settled' : 'Unsettled'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {activeCategoryFilter !== 'All' && (
          <button
            type="button"
            onClick={() => onSelectCategoryFilter('All')}
            className="no-print mt-2 w-full rounded-md border border-slate-200 py-1 text-center text-[11px] font-medium text-slate-600 hover:bg-slate-50"
          >
            Show all categories
          </button>
        )}
      </div>
    </aside>
  );
}
