import { Radar, X } from 'lucide-react';
import type { VagueTermMatch } from '../engine/types';

interface VagueWordRadarProps {
  vagueMatches: VagueTermMatch[];
  onSelectOption: (matchId: string, option: string) => void;
  onDismiss: (matchId: string) => void;
  onLockQuote: (quote: string) => void;
}

export function VagueWordRadar({
  vagueMatches,
  onSelectOption,
  onDismiss,
  onLockQuote,
}: VagueWordRadarProps) {
  const activeMatches = vagueMatches.filter((m) => !m.dismissed);

  if (vagueMatches.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="radar-heading"
      className="print-clean-card rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-amber-200/70 pb-2.5">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-amber-700" aria-hidden="true" />
          <div>
            <h2 id="radar-heading" className="text-sm font-semibold text-slate-900">
              Vague-Word Radar
            </h2>
            <p className="text-xs text-slate-600">
              Pick a quick clarification option to sharpen the client question below, or dismiss.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
          {activeMatches.length} flagged
        </span>
      </div>

      {activeMatches.length === 0 ? (
        <p className="mt-3 text-xs text-slate-600">
          All flagged vague terms have been dismissed.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {activeMatches.map((vm) => (
            <li
              key={vm.id}
              className="print-break-avoid rounded-lg border border-amber-200 bg-white p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLockQuote(vm.matchedText)}
                    className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-950 hover:bg-amber-200"
                    title="Click to highlight in original message"
                  >
                    “{vm.matchedText}”
                  </button>
                  <span className="text-[11px] font-medium text-slate-500">
                    → {vm.category}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onDismiss(vm.id)}
                  aria-label={`Dismiss vague word "${vm.matchedText}"`}
                  className="no-print inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Dismiss</span>
                </button>
              </div>

              <p className="mt-1.5 text-xs text-slate-600">{vm.explanation}</p>

              <div className="no-print mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-700 mr-1">
                  Clarify with:
                </span>
                {vm.options.map((opt) => {
                  const selected = vm.selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectOption(vm.id, opt)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                        selected
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-sky-500 hover:bg-sky-50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
