import { useState } from 'react';
import { Check, Copy, FileText, Printer } from 'lucide-react';
import {
  formatAllAsText,
  formatBriefAsText,
  formatChecklistAsText,
  formatQuestionsAsText,
} from '../data/templates';
import type { AssumptionItem, ClientQuestion, DraftBrief } from '../engine/types';

interface ExportBarProps {
  brief: DraftBrief;
  questions: ClientQuestion[];
  assumptions: AssumptionItem[];
}

type CopyTarget = 'brief' | 'checklist' | 'questions' | 'all' | null;

export function ExportBar({ brief, questions, assumptions }: ExportBarProps) {
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);

  const handleCopy = async (target: Exclude<CopyTarget, null>, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedTarget(target);
    window.setTimeout(() => {
      setCopiedTarget((curr) => (curr === target ? null : curr));
    }, 2000);
  };

  const buttons: Array<{
    key: Exclude<CopyTarget, null>;
    label: string;
    getText: () => string;
  }> = [
    {
      key: 'brief',
      label: 'Copy Brief',
      getText: () => formatBriefAsText(brief, assumptions),
    },
    {
      key: 'checklist',
      label: 'Copy Checklist',
      getText: () => formatChecklistAsText(brief.checklist),
    },
    {
      key: 'questions',
      label: 'Copy Client Questions',
      getText: () => formatQuestionsAsText(questions),
    },
    {
      key: 'all',
      label: 'Copy All (Plain Text)',
      getText: () => formatAllAsText(brief, questions, assumptions),
    },
  ];

  return (
    <section
      aria-label="Copy and export controls"
      className="no-print sticky bottom-3 z-20 rounded-xl border border-slate-300 bg-white/95 p-3 shadow-lg backdrop-blur-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <FileText className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <span>Ready for WhatsApp, Email, or Docs</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {buttons.map((btn) => {
            const isCopied = copiedTarget === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => handleCopy(btn.key, btn.getText())}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isCopied
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : btn.key === 'all'
                      ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isCopied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isCopied ? 'Copied!' : btn.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-200"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>
    </section>
  );
}
