import { useEffect, useMemo, useState } from 'react';
import { BookmarkCheck, FileCheck2, RotateCcw } from 'lucide-react';
import { AssumptionJar } from './components/AssumptionJar';
import { ClientQuestionsPanel } from './components/ClientQuestionsPanel';
import { DraftBriefPanel } from './components/DraftBriefPanel';
import { EvidenceBreakdown } from './components/EvidenceBreakdown';
import { ExportBar } from './components/ExportBar';
import { KnownLimitsNotice } from './components/KnownLimitsNotice';
import { PastePrivacyPanel } from './components/PastePrivacyPanel';
import { SourcePanel } from './components/SourcePanel';
import { VagueWordRadar } from './components/VagueWordRadar';
import { SAMPLE_REQUESTS } from './data/samples';
import { MAX_REQUEST_LENGTH } from './data/templates';
import { analyzeClientRequest } from './engine/analyzeClient';
import { detectPii, maskPiiText } from './engine/privacy';
import { buildDraftBriefFromItems, runRuleAnalysis, buildQuestionsFromAnalysis } from './engine/ruleAnalyzer';
import type {
  AnalysisItem,
  AnalysisResult,
  AssumptionItem,
  BriefCategory,
  BriefFields,
  ChecklistItem,
  ClientQuestion,
  DraftBrief,
  QuestionPriority,
  SampleRequest,
  VagueTermMatch,
} from './engine/types';

const STORAGE_KEY = 'briefready_saved_workspace_v1';

interface SavedWorkspace {
  rawInput: string;
  maskPiiEnabled: boolean;
  localMode: boolean;
  analysis: AnalysisResult | null;
  assumptions: AssumptionItem[];
}

function buildInitialAnalysis(): AnalysisResult {
  const defaultSample = SAMPLE_REQUESTS[2]; // Restaurant app like Swiggy
  const { items, vagueMatches } = runRuleAnalysis(defaultSample.text);
  return {
    analyzedText: defaultSample.text,
    modeUsed: 'local-rules',
    items,
    vagueMatches,
    brief: buildDraftBriefFromItems(items),
    questions: buildQuestionsFromAnalysis(items, vagueMatches),
  };
}

function loadSavedWorkspace(): SavedWorkspace | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedWorkspace;
    if (parsed && typeof parsed.rawInput === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useMemo(() => loadSavedWorkspace(), []);

  const [rawInput, setRawInput] = useState<string>(
    saved ? saved.rawInput : SAMPLE_REQUESTS[2].text,
  );
  const [maskPiiEnabled, setMaskPiiEnabled] = useState<boolean>(
    saved ? saved.maskPiiEnabled : false,
  );
  const [localMode, setLocalMode] = useState<boolean>(saved ? saved.localMode : false);
  const [saveInBrowser, setSaveInBrowser] = useState<boolean>(Boolean(saved));

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(() =>
    saved ? saved.analysis : buildInitialAnalysis(),
  );
  const [assumptions, setAssumptions] = useState<AssumptionItem[]>(
    saved ? saved.assumptions : [],
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lockedQuote, setLockedQuote] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<BriefCategory | 'All'>('All');

  const piiMatches = useMemo(() => detectPii(rawInput), [rawInput]);

  useEffect(() => {
    if (!saveInBrowser) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    try {
      const payload: SavedWorkspace = {
        rawInput,
        maskPiiEnabled,
        localMode,
        analysis,
        assumptions,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [saveInBrowser, rawInput, maskPiiEnabled, localMode, analysis, assumptions]);

  const runAnalysis = async (textToUse?: string, maskOverride?: boolean) => {
    const baseText = textToUse ?? rawInput;
    const shouldMask = maskOverride ?? maskPiiEnabled;

    if (!baseText.trim()) {
      setValidationError('Please paste a client request or choose a sample before analysing.');
      return;
    }

    if (baseText.length > MAX_REQUEST_LENGTH) {
      setValidationError(
        `Request is too long (${baseText.length} chars). Maximum allowed is ${MAX_REQUEST_LENGTH} characters.`,
      );
      return;
    }

    setValidationError(null);
    setIsAnalyzing(true);
    setLockedQuote(null);
    setActiveCategoryFilter('All');

    const effectiveText = shouldMask ? maskPiiText(baseText).maskedText : baseText;

    try {
      const result = await analyzeClientRequest(effectiveText, { localMode });
      setAnalysis(result);
      setAssumptions([]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectSample = (sample: SampleRequest) => {
    setRawInput(sample.text);
    setMaskPiiEnabled(false);
    setValidationError(null);
    void runAnalysis(sample.text, false);
  };

  const handleToggleMaskPii = () => {
    const next = !maskPiiEnabled;
    setMaskPiiEnabled(next);
    if (analysis && rawInput.trim()) {
      void runAnalysis(rawInput, next);
    }
  };

  const handleClearAll = () => {
    setRawInput('');
    setMaskPiiEnabled(false);
    setAnalysis(null);
    setAssumptions([]);
    setLockedQuote(null);
    setActiveCategoryFilter('All');
    setValidationError(null);
    setSaveInBrowser(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Item mutation handlers
  const handleUpdateItem = (id: string, patch: Partial<AnalysisItem>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextItems = prev.items.map((item) =>
        item.id === id ? { ...item, ...patch, source: 'user' as const } : item,
      );
      return {
        ...prev,
        items: nextItems,
        brief: buildDraftBriefFromItems(nextItems),
      };
    });
  };

  const handleAddItem = (newItem: Omit<AnalysisItem, 'id' | 'source'>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const created: AnalysisItem = {
        ...newItem,
        id: `user-item-${Date.now()}`,
        source: 'user',
      };
      const nextItems = [created, ...prev.items];
      return {
        ...prev,
        items: nextItems,
        brief: buildDraftBriefFromItems(nextItems),
      };
    });
  };

  const handleDeleteItem = (id: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextItems = prev.items.filter((i) => i.id !== id);
      return {
        ...prev,
        items: nextItems,
        brief: buildDraftBriefFromItems(nextItems),
      };
    });
  };

  // Vague-Word Radar handlers
  const handleSelectVagueOption = (matchId: string, option: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextVague: VagueTermMatch[] = prev.vagueMatches.map((vm) =>
        vm.id === matchId
          ? { ...vm, selectedOption: vm.selectedOption === option ? undefined : option }
          : vm,
      );
      const target = nextVague.find((vm) => vm.id === matchId);
      if (!target) return { ...prev, vagueMatches: nextVague };

      const updatedText = target.selectedOption
        ? `For "${target.matchedText}", does "${target.selectedOption}" match what you had in mind?`
        : target.suggestedQuestion;

      const existingIdx = prev.questions.findIndex((q) => q.fromVagueMatchId === matchId);
      let nextQuestions = [...prev.questions];
      if (existingIdx >= 0) {
        nextQuestions[existingIdx] = { ...nextQuestions[existingIdx], text: updatedText };
      } else {
        nextQuestions = [
          {
            id: `q-vague-custom-${Date.now()}`,
            text: updatedText,
            priority: 'Blocker',
            category: target.category,
            fromVagueMatchId: matchId,
          },
          ...nextQuestions,
        ];
      }

      return { ...prev, vagueMatches: nextVague, questions: nextQuestions };
    });
  };

  const handleDismissVague = (matchId: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextVague = prev.vagueMatches.map((vm) =>
        vm.id === matchId ? { ...vm, dismissed: true } : vm,
      );
      const nextQuestions = prev.questions.filter((q) => q.fromVagueMatchId !== matchId);
      return { ...prev, vagueMatches: nextVague, questions: nextQuestions };
    });
  };

  // Assumption Jar handlers
  const handleAddAssumption = (text: string, category: BriefCategory) => {
    const assumptionId = `assumption-${Date.now()}`;
    const questionId = `q-assumption-${Date.now()}`;

    const newAssumption: AssumptionItem = {
      id: assumptionId,
      text,
      category,
      tag: 'Our assumption — needs approval',
      questionId,
    };

    const newQuestion: ClientQuestion = {
      id: questionId,
      text: `Please confirm our working assumption (${category}): ${text}`,
      priority: 'Important',
      category,
      fromAssumptionId: assumptionId,
    };

    setAssumptions((prev) => [...prev, newAssumption]);
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            questions: [...prev.questions, newQuestion],
          }
        : prev,
    );
  };

  const handleDeleteAssumption = (id: string) => {
    setAssumptions((prev) => prev.filter((a) => a.id !== id));
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.filter((q) => q.fromAssumptionId !== id),
          }
        : prev,
    );
  };

  // Draft Brief & Checklist handlers
  const handleUpdateBriefField = (key: keyof BriefFields, value: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextBrief: DraftBrief = {
        ...prev.brief,
        fields: { ...prev.brief.fields, [key]: value },
      };
      return { ...prev, brief: nextBrief };
    });
  };

  const handleUpdateChecklistItem = (id: string, patch: Partial<ChecklistItem>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const nextChecklist = prev.brief.checklist.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      );
      return { ...prev, brief: { ...prev.brief, checklist: nextChecklist } };
    });
  };

  const handleAddChecklistItem = (text: string, category: BriefCategory) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const newItem: ChecklistItem = {
        id: `chk-user-${Date.now()}`,
        text,
        category,
        status: 'To be confirmed',
      };
      return {
        ...prev,
        brief: { ...prev.brief, checklist: [...prev.brief.checklist, newItem] },
      };
    });
  };

  const handleDeleteChecklistItem = (id: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        brief: {
          ...prev.brief,
          checklist: prev.brief.checklist.filter((c) => c.id !== id),
        },
      };
    });
  };

  const handleResetBriefFromConfirmed = () => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        brief: buildDraftBriefFromItems(prev.items),
      };
    });
  };

  // Question handlers
  const handleUpdateQuestion = (id: string, patch: Partial<ClientQuestion>) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
      };
    });
  };

  const handleAddQuestion = (
    text: string,
    priority: QuestionPriority,
    category: BriefCategory,
  ) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      const created: ClientQuestion = {
        id: `q-user-${Date.now()}`,
        text,
        priority,
        category,
      };
      return { ...prev, questions: [created, ...prev.questions] };
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return { ...prev, questions: prev.questions.filter((q) => q.id !== id) };
    });
  };

  const handleResetAllQuestions = () => {
    setAnalysis((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: buildQuestionsFromAnalysis(prev.items, prev.vagueMatches),
      };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header + Required Draft Banner */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  BriefReady
                </h1>
                <span className="rounded-full border border-amber-500/50 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
                  Draft — review before sending
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Turn vague DMs &amp; emails into quote-grounded briefs and client questions.
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={saveInBrowser}
                onChange={(e) => setSaveInBrowser(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-400"
              />
              <BookmarkCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Save draft in browser</span>
            </label>

            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 transition hover:bg-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 pb-24 sm:px-6">
        {/* Known Limits Notice (Always visible & printable) */}
        <KnownLimitsNotice />

        {/* Step 1: Paste & Privacy Pre-Check */}
        <PastePrivacyPanel
          rawInput={rawInput}
          onChangeInput={(val) => {
            setRawInput(val);
            if (validationError) setValidationError(null);
          }}
          piiMatches={piiMatches}
          maskPiiEnabled={maskPiiEnabled}
          onToggleMaskPii={handleToggleMaskPii}
          localMode={localMode}
          onToggleLocalMode={() => setLocalMode((prev) => !prev)}
          isAnalyzing={isAnalyzing}
          validationError={validationError}
          onAnalyze={() => void runAnalysis()}
          onSelectSample={handleSelectSample}
        />

        {/* Step 2 & 3: Split-View Review & Editing */}
        {analysis ? (
          <>
            <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Read-only Source + Quote Lock + Decision Map */}
              <div className="lg:col-span-4">
                <SourcePanel
                  analyzedText={analysis.analyzedText}
                  lockedQuote={lockedQuote}
                  onUnlockQuote={() => setLockedQuote(null)}
                  items={analysis.items}
                  activeCategoryFilter={activeCategoryFilter}
                  onSelectCategoryFilter={setActiveCategoryFilter}
                  isMasked={maskPiiEnabled && piiMatches.length > 0}
                  modeUsed={analysis.modeUsed}
                  fallbackNotice={analysis.fallbackNotice}
                />
              </div>

              {/* Right Column: Analysis, Radar, Assumptions, Brief, Questions */}
              <div className="space-y-5 lg:col-span-8">
                <EvidenceBreakdown
                  items={analysis.items}
                  analyzedText={analysis.analyzedText}
                  lockedQuote={lockedQuote}
                  onLockQuote={(q) =>
                    setLockedQuote((curr) =>
                      curr && curr.toLowerCase() === q.toLowerCase() ? null : q,
                    )
                  }
                  activeCategoryFilter={activeCategoryFilter}
                  onUpdateItem={handleUpdateItem}
                  onAddItem={handleAddItem}
                  onDeleteItem={handleDeleteItem}
                />

                <VagueWordRadar
                  vagueMatches={analysis.vagueMatches}
                  onSelectOption={handleSelectVagueOption}
                  onDismiss={handleDismissVague}
                  onLockQuote={(q) => setLockedQuote(q)}
                />

                <AssumptionJar
                  assumptions={assumptions}
                  onAddAssumption={handleAddAssumption}
                  onDeleteAssumption={handleDeleteAssumption}
                />

                <DraftBriefPanel
                  brief={analysis.brief}
                  onUpdateField={handleUpdateBriefField}
                  onUpdateChecklistItem={handleUpdateChecklistItem}
                  onAddChecklistItem={handleAddChecklistItem}
                  onDeleteChecklistItem={handleDeleteChecklistItem}
                  onResetFromConfirmed={handleResetBriefFromConfirmed}
                />

                <div className="space-y-2">
                  <ClientQuestionsPanel
                    questions={analysis.questions}
                    onUpdateQuestion={handleUpdateQuestion}
                    onAddQuestion={handleAddQuestion}
                    onDeleteQuestion={handleDeleteQuestion}
                  />
                  <div className="no-print flex justify-end">
                    <button
                      type="button"
                      onClick={handleResetAllQuestions}
                      className="text-[11px] font-medium text-slate-500 underline hover:text-slate-800"
                    >
                      Rebuild questions from current items
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4: Sticky Copy & Export Bar */}
            <ExportBar
              brief={analysis.brief}
              questions={analysis.questions}
              assumptions={assumptions}
            />
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">
              Workspace cleared — paste a client message or click any sample above to begin.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Nothing is stored on any server; unconfirmed details stay marked “To be confirmed”.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
