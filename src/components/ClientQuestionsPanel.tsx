import { useState } from 'react';
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { DECISION_MAP_DEFINITIONS } from '../data/templates';
import type { BriefCategory, ClientQuestion, QuestionPriority } from '../engine/types';
import { PriorityBadge } from './LabelBadge';

interface ClientQuestionsPanelProps {
  questions: ClientQuestion[];
  onUpdateQuestion: (id: string, patch: Partial<ClientQuestion>) => void;
  onAddQuestion: (text: string, priority: QuestionPriority, category: BriefCategory) => void;
  onDeleteQuestion: (id: string) => void;
}

const PRIORITY_GROUPS: QuestionPriority[] = ['Blocker', 'Important', 'Nice to know'];

export function ClientQuestionsPanel({
  questions,
  onUpdateQuestion,
  onAddQuestion,
  onDeleteQuestion,
}: ClientQuestionsPanelProps) {
  const [newText, setNewText] = useState('');
  const [newPriority, setNewPriority] = useState<QuestionPriority>('Blocker');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Deliverables');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddQuestion(newText.trim(), newPriority, newCategory);
    setNewText('');
  };

  return (
    <section
      aria-labelledby="questions-heading"
      className="print-clean-card rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-slate-700" aria-hidden="true" />
          <div>
            <h2 id="questions-heading" className="text-sm font-semibold text-slate-900">
              Prioritised Client Questions
            </h2>
            <p className="text-xs text-slate-600">
              Derived from Unclear points, Missing gaps, Vague-Word Radar, and Assumption Jar.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {questions.length} total
        </span>
      </div>

      {/* Add Question Form */}
      <form onSubmit={handleAdd} className="no-print mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="New question priority"
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as QuestionPriority)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium"
        >
          {PRIORITY_GROUPS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          aria-label="New question category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium"
        >
          {DECISION_MAP_DEFINITIONS.map((d) => (
            <option key={d.category} value={d.category}>
              {d.shortLabel}
            </option>
          ))}
        </select>
        <input
          type="text"
          aria-label="New client question"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a custom question to send the client..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      {/* Grouped Questions */}
      <div className="mt-4 space-y-4">
        {PRIORITY_GROUPS.map((group) => {
          const groupItems = questions.filter((q) => q.priority === group);
          if (groupItems.length === 0) return null;

          return (
            <div key={group} className="space-y-2">
              <div className="flex items-center gap-2">
                <PriorityBadge priority={group} />
                <span className="text-xs text-slate-500">({groupItems.length})</span>
              </div>

              <ul className="space-y-2">
                {groupItems.map((q) => (
                  <li
                    key={q.id}
                    className="print-break-avoid flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
                  >
                    <div className="min-w-[220px] flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          {q.category}
                        </span>
                        {q.fromAssumptionId && (
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900">
                            From Assumption Jar
                          </span>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        aria-label={`Edit question in ${q.category}`}
                        value={q.text}
                        onChange={(e) => onUpdateQuestion(q.id, { text: e.target.value })}
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-900"
                      />
                    </div>

                    <div className="no-print flex items-center gap-1">
                      <select
                        aria-label="Change question priority"
                        value={q.priority}
                        onChange={(e) =>
                          onUpdateQuestion(q.id, {
                            priority: e.target.value as QuestionPriority,
                          })
                        }
                        className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700"
                      >
                        {PRIORITY_GROUPS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q.id)}
                        aria-label={`Delete question "${q.text}"`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        {questions.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
            No client questions remaining.
          </p>
        )}
      </div>
    </section>
  );
}
