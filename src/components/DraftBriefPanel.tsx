import { CheckCircle2, ClipboardList, HelpCircle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DECISION_MAP_DEFINITIONS, TO_BE_CONFIRMED } from '../data/templates';
import type { BriefCategory, BriefFields, ChecklistItem, DraftBrief } from '../engine/types';

interface DraftBriefPanelProps {
  brief: DraftBrief;
  onUpdateField: (key: keyof BriefFields, value: string) => void;
  onUpdateChecklistItem: (id: string, patch: Partial<ChecklistItem>) => void;
  onAddChecklistItem: (text: string, category: BriefCategory) => void;
  onDeleteChecklistItem: (id: string) => void;
  onResetFromConfirmed: () => void;
}

export function DraftBriefPanel({
  brief,
  onUpdateField,
  onUpdateChecklistItem,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onResetFromConfirmed,
}: DraftBriefPanelProps) {
  const [newCheckText, setNewCheckText] = useState('');
  const [newCheckCat, setNewCheckCat] = useState<BriefCategory>('Deliverables');

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    onAddChecklistItem(newCheckText.trim(), newCheckCat);
    setNewCheckText('');
  };

  return (
    <section
      aria-labelledby="draft-brief-heading"
      className="print-clean-card rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <div>
            <h2 id="draft-brief-heading" className="text-sm font-semibold text-slate-900">
              Editable Draft Brief &amp; Deliverables Checklist
            </h2>
            <p className="text-xs text-slate-600">
              Built from Confirmed items only. Unsettled fields default to “To be confirmed”.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetFromConfirmed}
          className="no-print inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title="Re-sync brief fields and checklist from Confirmed items"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sync from Confirmed</span>
        </button>
      </div>

      {/* 7 Editable Brief Fields */}
      <div className="grid gap-3 sm:grid-cols-2">
        {DECISION_MAP_DEFINITIONS.map((def) => {
          const val = brief.fields[def.fieldKey];
          const isUnsettled = !val.trim() || val.trim() === TO_BE_CONFIRMED;
          return (
            <div
              key={def.fieldKey}
              className={`print-break-avoid rounded-lg border p-2.5 ${
                def.fieldKey === 'deliverables' || def.fieldKey === 'keyFeatures'
                  ? 'sm:col-span-2'
                  : ''
              } ${
                isUnsettled
                  ? 'border-dashed border-slate-300 bg-slate-50/70'
                  : 'border-emerald-200 bg-emerald-50/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`brief-field-${def.fieldKey}`}
                  className="text-xs font-semibold text-slate-800"
                >
                  {def.shortLabel}
                </label>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    isUnsettled ? 'text-slate-500' : 'text-emerald-800'
                  }`}
                >
                  {isUnsettled ? 'To be confirmed' : 'Grounded'}
                </span>
              </div>
              <textarea
                id={`brief-field-${def.fieldKey}`}
                rows={2}
                value={val}
                onChange={(e) => onUpdateField(def.fieldKey, e.target.value)}
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    onUpdateField(def.fieldKey, TO_BE_CONFIRMED);
                  }
                }}
                className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-900"
              />
            </div>
          );
        })}
      </div>

      {/* Deliverables Checklist */}
      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Deliverables &amp; Scope Checklist
        </h3>

        <ul className="mt-2.5 space-y-2">
          {brief.checklist.map((item) => {
            const isConfirmed = item.status === 'Confirmed';
            return (
              <li
                key={item.id}
                className="print-break-avoid flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    onUpdateChecklistItem(item.id, {
                      status: isConfirmed ? 'To be confirmed' : 'Confirmed',
                    })
                  }
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                    isConfirmed
                      ? 'border-emerald-700/30 bg-emerald-50 text-emerald-900'
                      : 'border-dashed border-slate-400 bg-white text-slate-700'
                  }`}
                  title="Toggle checklist item status"
                >
                  {isConfirmed ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <HelpCircle className="h-3 w-3 text-slate-500" aria-hidden="true" />
                  )}
                  <span>{item.status}</span>
                </button>

                <input
                  type="text"
                  aria-label={`Checklist item for ${item.category}`}
                  value={item.text}
                  onChange={(e) => onUpdateChecklistItem(item.id, { text: e.target.value })}
                  className="min-w-[180px] flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900"
                />

                <button
                  type="button"
                  onClick={() => onDeleteChecklistItem(item.id)}
                  aria-label={`Delete checklist item "${item.text}"`}
                  className="no-print rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        <form onSubmit={handleAddChecklist} className="no-print mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Checklist category"
            value={newCheckCat}
            onChange={(e) => setNewCheckCat(e.target.value as BriefCategory)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
          >
            {DECISION_MAP_DEFINITIONS.map((d) => (
              <option key={d.category} value={d.category}>
                {d.shortLabel}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="New checklist item"
            value={newCheckText}
            onChange={(e) => setNewCheckText(e.target.value)}
            placeholder="Add checklist deliverable or milestone..."
            className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </form>
      </div>
    </section>
  );
}
