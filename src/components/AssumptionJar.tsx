import { useState } from 'react';
import { Lightbulb, Plus, Trash2 } from 'lucide-react';
import { DECISION_MAP_DEFINITIONS } from '../data/templates';
import type { AssumptionItem, BriefCategory } from '../engine/types';

interface AssumptionJarProps {
  assumptions: AssumptionItem[];
  onAddAssumption: (text: string, category: BriefCategory) => void;
  onDeleteAssumption: (id: string) => void;
}

export function AssumptionJar({
  assumptions,
  onAddAssumption,
  onDeleteAssumption,
}: AssumptionJarProps) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<BriefCategory>('Features');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddAssumption(text.trim(), category);
    setText('');
  };

  return (
    <section
      aria-labelledby="assumption-heading"
      className="print-clean-card rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
        <Lightbulb className="h-4 w-4 text-sky-700" aria-hidden="true" />
        <div>
          <h2 id="assumption-heading" className="text-sm font-semibold text-slate-900">
            Assumption Jar
          </h2>
          <p className="text-xs text-slate-600">
            Propose working assumptions here — tagged{' '}
            <span className="font-semibold">“Our assumption — needs approval”</span> and added
            as client confirmation questions automatically.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="no-print mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="Assumption category"
          value={category}
          onChange={(e) => setCategory(e.target.value as BriefCategory)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800"
        >
          {DECISION_MAP_DEFINITIONS.map((d) => (
            <option key={d.category} value={d.category}>
              {d.shortLabel}
            </option>
          ))}
        </select>
        <input
          type="text"
          aria-label="Working assumption"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g., Phase 1 covers menu display + WhatsApp order form (no online payment)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Assumption</span>
        </button>
      </form>

      {assumptions.length > 0 && (
        <ul className="mt-3 space-y-2">
          {assumptions.map((a) => (
            <li
              key={a.id}
              className="print-break-avoid flex items-start justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/40 p-2.5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-sky-700/30 bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                    {a.tag}
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">{a.category}</span>
                </div>
                <p className="text-xs font-medium text-slate-900">{a.text}</p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteAssumption(a.id)}
                aria-label={`Remove assumption "${a.text}"`}
                className="no-print rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
