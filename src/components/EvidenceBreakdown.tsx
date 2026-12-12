import { useState } from 'react';
import { Pencil, Plus, Quote, Trash2, Check, X } from 'lucide-react';
import { DECISION_MAP_DEFINITIONS } from '../data/templates';
import { verifyVerbatimQuote } from '../engine/quoteVerifier';
import type { AnalysisItem, BriefCategory, ItemLabel } from '../engine/types';
import { LabelBadge } from './LabelBadge';

interface EvidenceBreakdownProps {
  items: AnalysisItem[];
  analyzedText: string;
  lockedQuote: string | null;
  onLockQuote: (quote: string) => void;
  activeCategoryFilter: BriefCategory | 'All';
  onUpdateItem: (id: string, patch: Partial<AnalysisItem>) => void;
  onAddItem: (newItem: Omit<AnalysisItem, 'id' | 'source'>) => void;
  onDeleteItem: (id: string) => void;
}

export function EvidenceBreakdown({
  items,
  analyzedText,
  lockedQuote,
  onLockQuote,
  activeCategoryFilter,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
}: EvidenceBreakdownProps) {
  const [labelFilter, setLabelFilter] = useState<ItemLabel | 'All'>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [editCategory, setEditCategory] = useState<BriefCategory>('Deliverables');
  const [editLabel, setEditLabel] = useState<ItemLabel>('Unclear');
  const [editError, setEditError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newText, setNewText] = useState('');
  const [newQuote, setNewQuote] = useState('');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Deliverables');
  const [newLabel, setNewLabel] = useState<ItemLabel>('Unclear');
  const [addError, setAddError] = useState<string | null>(null);

  const counts = {
    All: items.length,
    Confirmed: items.filter((i) => i.label === 'Confirmed').length,
    Unclear: items.filter((i) => i.label === 'Unclear').length,
    Missing: items.filter((i) => i.label === 'Missing').length,
  };

  const filteredItems = items.filter((item) => {
    if (activeCategoryFilter !== 'All' && item.category !== activeCategoryFilter) {
      return false;
    }
    if (labelFilter !== 'All' && item.label !== labelFilter) {
      return false;
    }
    return true;
  });

  const startEdit = (item: AnalysisItem) => {
    setEditingId(item.id);
    setEditText(item.item);
    setEditQuote(item.quote);
    setEditCategory(item.category);
    setEditLabel(item.label);
    setEditError(null);
  };

  const saveEdit = (id: string) => {
    if (!editText.trim()) {
      setEditError('Item description cannot be empty.');
      return;
    }

    if (editLabel === 'Confirmed') {
      const check = verifyVerbatimQuote(editQuote, analyzedText);
      if (!check.verified) {
        setEditError(
          'Strict Evidence Rule: Confirmed items require an exact verbatim quote from the original message.',
        );
        return;
      }
      onUpdateItem(id, {
        item: editText.trim(),
        label: 'Confirmed',
        quote: check.matchedSubstring,
        quoteVerified: true,
        category: editCategory,
        verificationNote: undefined,
      });
    } else if (editLabel === 'Unclear') {
      const check = editQuote.trim() ? verifyVerbatimQuote(editQuote, analyzedText) : null;
      onUpdateItem(id, {
        item: editText.trim(),
        label: 'Unclear',
        quote: check?.verified ? check.matchedSubstring : '',
        quoteVerified: Boolean(check?.verified),
        category: editCategory,
      });
    } else {
      onUpdateItem(id, {
        item: editText.trim(),
        label: 'Missing',
        quote: '',
        quoteVerified: false,
        category: editCategory,
      });
    }

    setEditingId(null);
    setEditError(null);
  };

  const handleLabelQuickChange = (item: AnalysisItem, targetLabel: ItemLabel) => {
    if (targetLabel === 'Confirmed') {
      const check = verifyVerbatimQuote(item.quote, analyzedText);
      if (!check.verified) {
        startEdit(item);
        setEditLabel('Confirmed');
        setEditError(
          'Paste a verbatim quote from the client message to mark this Confirmed.',
        );
        return;
      }
      onUpdateItem(item.id, {
        label: 'Confirmed',
        quote: check.matchedSubstring,
        quoteVerified: true,
        verificationNote: undefined,
      });
      return;
    }

    onUpdateItem(item.id, {
      label: targetLabel,
      ...(targetLabel === 'Missing' ? { quote: '', quoteVerified: false } : {}),
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) {
      setAddError('Please enter a point description.');
      return;
    }

    let finalQuote = '';
    let verified = false;
    if (newLabel === 'Confirmed') {
      const check = verifyVerbatimQuote(newQuote, analyzedText);
      if (!check.verified) {
        setAddError(
          'Strict Evidence Rule: A Confirmed point must include an exact verbatim quote from the pasted message.',
        );
        return;
      }
      finalQuote = check.matchedSubstring;
      verified = true;
    } else if (newLabel === 'Unclear' && newQuote.trim()) {
      const check = verifyVerbatimQuote(newQuote, analyzedText);
      if (check.verified) {
        finalQuote = check.matchedSubstring;
        verified = true;
      }
    }

    onAddItem({
      item: newText.trim(),
      label: newLabel,
      quote: finalQuote,
      quoteVerified: verified,
      category: newCategory,
      reason: 'Added manually during review.',
    });

    setNewText('');
    setNewQuote('');
    setNewLabel('Unclear');
    setAddError(null);
    setShowAddForm(false);
  };

  return (
    <section
      aria-labelledby="evidence-heading"
      className="print-clean-card rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 id="evidence-heading" className="text-sm font-semibold text-slate-900">
            Evidence Breakdown
          </h2>
          <p className="text-xs text-slate-600">
            Every Confirmed item is locked to an exact verbatim quote from the request.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="no-print inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Point</span>
        </button>
      </div>

      {/* Filter pills */}
      <div
        className="no-print mt-3 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter items by status"
      >
        {(['All', 'Confirmed', 'Unclear', 'Missing'] as const).map((tab) => {
          const active = labelFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setLabelFilter(tab)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                }`}
              >
                {counts[tab]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Add new item form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="no-print mt-3 rounded-lg border border-sky-200 bg-sky-50/50 p-3 space-y-2.5"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">Status</label>
              <select
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value as ItemLabel)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="Confirmed">Confirmed (requires verbatim quote)</option>
                <option value="Unclear">Unclear</option>
                <option value="Missing">Missing</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                {DECISION_MAP_DEFINITIONS.map((d) => (
                  <option key={d.category} value={d.category}>
                    {d.category}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700">Point summary</label>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="e.g., Client needs mobile-first checkout"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          {newLabel !== 'Missing' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Verbatim quote from client message {newLabel === 'Confirmed' ? '(required)' : '(optional)'}
              </label>
              <input
                type="text"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
                placeholder="Copy exact phrase from left panel"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          )}
          {addError && <p className="text-xs font-medium text-rose-700">{addError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddError(null);
              }}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
            >
              Save Point
            </button>
          </div>
        </form>
      )}

      {/* Items list */}
      <ul className="mt-3 space-y-2.5">
        {filteredItems.length === 0 ? (
          <li className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
            No items match the current filter.
          </li>
        ) : (
          filteredItems.map((item) => {
            const isEditing = editingId === item.id;
            const isLocked = Boolean(
              item.quote && lockedQuote && item.quote.toLowerCase() === lockedQuote.toLowerCase(),
            );

            return (
              <li
                key={item.id}
                className={`print-break-avoid rounded-lg border p-3 transition ${
                  isLocked
                    ? 'border-amber-400 bg-amber-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        aria-label="Edit item status"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value as ItemLabel)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Unclear">Unclear</option>
                        <option value="Missing">Missing</option>
                      </select>
                      <select
                        aria-label="Edit item category"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as BriefCategory)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        {DECISION_MAP_DEFINITIONS.map((d) => (
                          <option key={d.category} value={d.category}>
                            {d.category}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      aria-label="Edit item description"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    {editLabel !== 'Missing' && (
                      <input
                        type="text"
                        aria-label="Edit verbatim quote"
                        value={editQuote}
                        onChange={(e) => setEditQuote(e.target.value)}
                        placeholder="Exact verbatim quote from source text"
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    )}
                    {editError && (
                      <p role="alert" className="text-xs font-medium text-rose-700">
                        {editError}
                      </p>
                    )}
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditError(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <LabelBadge label={item.label} />
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.category}
                        </span>
                      </div>

                      <div className="no-print flex items-center gap-1">
                        <select
                          aria-label={`Change label for ${item.item}`}
                          value={item.label}
                          onChange={(e) =>
                            handleLabelQuickChange(item, e.target.value as ItemLabel)
                          }
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Unclear">Unclear</option>
                          <option value="Missing">Missing</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit "${item.item}"`}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Delete "${item.item}"`}
                          className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm font-medium text-slate-900">{item.item}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.reason}</p>

                    {item.quote && item.quoteVerified && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => onLockQuote(item.quote)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition ${
                            isLocked
                              ? 'border-amber-500 bg-amber-100 font-semibold text-amber-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400 hover:bg-amber-50'
                          }`}
                        >
                          <Quote className="h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
                          <span>“{item.quote}”</span>
                          <span className="no-print text-[10px] font-medium text-slate-500">
                            {isLocked ? '(Locked)' : '(Locate)'}
                          </span>
                        </button>
                      </div>
                    )}

                    {item.verificationNote && (
                      <p className="mt-1.5 text-[11px] font-medium text-amber-800">
                        {item.verificationNote}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
