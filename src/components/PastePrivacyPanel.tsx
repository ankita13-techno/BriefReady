import { Cpu, Lock, Play, Shield, ShieldCheck } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../data/samples';
import { MAX_REQUEST_LENGTH } from '../data/templates';
import type { PiiMatch, SampleRequest } from '../engine/types';

interface PastePrivacyPanelProps {
  rawInput: string;
  onChangeInput: (val: string) => void;
  piiMatches: PiiMatch[];
  maskPiiEnabled: boolean;
  onToggleMaskPii: () => void;
  localMode: boolean;
  onToggleLocalMode: () => void;
  isAnalyzing: boolean;
  validationError: string | null;
  onAnalyze: (overrideText?: string) => void;
  onSelectSample: (sample: SampleRequest) => void;
}

export function PastePrivacyPanel({
  rawInput,
  onChangeInput,
  piiMatches,
  maskPiiEnabled,
  onToggleMaskPii,
  localMode,
  onToggleLocalMode,
  isAnalyzing,
  validationError,
  onAnalyze,
  onSelectSample,
}: PastePrivacyPanelProps) {
  const emailCount = piiMatches.filter((m) => m.type === 'email').length;
  const phoneCount = piiMatches.filter((m) => m.type === 'phone').length;
  const overLimit = rawInput.length > MAX_REQUEST_LENGTH;

  return (
    <section
      aria-labelledby="paste-heading"
      className="no-print rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="paste-heading" className="text-sm font-semibold text-slate-900">
            1. Paste Client Request &amp; Privacy Pre-Check
          </h2>
          <p className="text-xs text-slate-600">
            Paste a chat, DM, or email — or test immediately with a one-click sample below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sample requests">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Try sample:</span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 transition hover:border-sky-500 hover:bg-sky-50 hover:text-sky-900"
              title={`Load & analyse: "${sample.text}"`}
            >
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                {sample.channel}
              </span>
              <span>{sample.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="client-request-textarea" className="sr-only">
          Client request message
        </label>
        <textarea
          id="client-request-textarea"
          rows={4}
          value={rawInput}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder='Paste a vague client message here, e.g. "Make an app like Swiggy for my restaurant ASAP. I will give the menu."'
          className={`w-full rounded-lg border bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:bg-white ${
            overLimit ? 'border-rose-500' : 'border-slate-300'
          }`}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Privacy Helper */}
            <button
              type="button"
              onClick={onToggleMaskPii}
              aria-pressed={maskPiiEnabled}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium transition ${
                maskPiiEnabled
                  ? 'border-emerald-700/40 bg-emerald-50 text-emerald-900'
                  : piiMatches.length > 0
                    ? 'border-amber-600/50 bg-amber-50 text-amber-950 hover:bg-amber-100'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {maskPiiEnabled ? (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Shield className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              )}
              <span>
                {maskPiiEnabled
                  ? 'Emails & phones masked'
                  : 'Mask emails & phone numbers'}
              </span>
              {piiMatches.length > 0 && (
                <span className="rounded-full bg-white/80 px-1.5 py-0.2 text-[11px] font-semibold">
                  {emailCount > 0 ? `${emailCount} email` : ''}
                  {emailCount > 0 && phoneCount > 0 ? ', ' : ''}
                  {phoneCount > 0 ? `${phoneCount} phone` : ''}
                </span>
              )}
            </button>

            {/* Local Mode Toggle */}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={localMode}
                onChange={onToggleLocalMode}
                className="h-3.5 w-3.5 rounded border-slate-400 text-sky-700"
              />
              {localMode ? (
                <Lock className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              ) : (
                <Cpu className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              )}
              <span>Local Mode (stays in browser)</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-[11px] ${
                overLimit ? 'font-semibold text-rose-700' : 'text-slate-500'
              }`}
            >
              {rawInput.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} chars
            </span>

            <button
              type="button"
              disabled={isAnalyzing || overLimit}
              onClick={() => onAnalyze()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{isAnalyzing ? 'Analysing...' : 'Analyse Request'}</span>
            </button>
          </div>
        </div>

        {validationError && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
            {validationError}
          </p>
        )}
      </div>
    </section>
  );
}
