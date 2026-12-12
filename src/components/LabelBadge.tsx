import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  Sparkles,
} from 'lucide-react';
import type { ItemLabel, QuestionPriority } from '../engine/types';

export function LabelBadge({ label }: { label: ItemLabel }) {
  if (label === 'Confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/30 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
        <span>Confirmed</span>
      </span>
    );
  }

  if (label === 'Unclear') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-700/35 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
        <span>Unclear</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-dashed border-rose-700/45 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
      <HelpCircle className="h-3.5 w-3.5 shrink-0 text-rose-700" aria-hidden="true" />
      <span>Missing</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: QuestionPriority }) {
  if (priority === 'Blocker') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-700/35 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-900">
        <AlertOctagon className="h-3 w-3 shrink-0 text-rose-700" aria-hidden="true" />
        <span>Blocker</span>
      </span>
    );
  }

  if (priority === 'Important') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-700/35 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-950">
        <Info className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
        <span>Important</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-dashed border-slate-400 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700">
      <Sparkles className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />
      <span>Nice to know</span>
    </span>
  );
}
