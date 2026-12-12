export type ItemLabel = 'Confirmed' | 'Unclear' | 'Missing';

export type BriefCategory =
  | 'Deliverables'
  | 'Pages / Screens'
  | 'Features'
  | 'Content Owner'
  | 'Timeline / Deadline'
  | 'Revisions'
  | 'Definition of Done';

export type QuestionPriority = 'Blocker' | 'Important' | 'Nice to know';

export type AnalysisSource = 'rule' | 'ai' | 'user';

export interface AnalysisItem {
  id: string;
  item: string;
  label: ItemLabel;
  quote: string;
  reason: string;
  category: BriefCategory;
  source: AnalysisSource;
  quoteVerified: boolean;
  verificationNote?: string;
}

export interface VagueTermMatch {
  id: string;
  term: string;
  matchedText: string;
  start: number;
  end: number;
  category: BriefCategory;
  explanation: string;
  options: string[];
  suggestedQuestion: string;
  dismissed: boolean;
  selectedOption?: string;
}

export interface AssumptionItem {
  id: string;
  text: string;
  category: BriefCategory;
  tag: 'Our assumption — needs approval';
  questionId: string;
}

export interface ClientQuestion {
  id: string;
  text: string;
  priority: QuestionPriority;
  category: BriefCategory;
  sourceItemId?: string;
  fromAssumptionId?: string;
  fromVagueMatchId?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  category: BriefCategory;
  status: 'Confirmed' | 'To be confirmed';
  quote?: string;
}

export interface BriefFields {
  deliverables: string;
  pagesScreens: string;
  keyFeatures: string;
  contentAssetOwner: string;
  timelineDeadline: string;
  revisions: string;
  definitionOfDone: string;
}

export interface DraftBrief {
  fields: BriefFields;
  checklist: ChecklistItem[];
}

export interface PiiMatch {
  type: 'email' | 'phone';
  original: string;
  masked: string;
  start: number;
  end: number;
}

export interface QuoteVerificationResult {
  verified: boolean;
  matchType: 'exact' | 'normalized' | 'none';
  start: number;
  end: number;
  matchedSubstring: string;
}

export interface AnalysisResult {
  analyzedText: string;
  modeUsed: 'local-rules' | 'ai-verified' | 'ai-fallback-local';
  fallbackNotice?: string;
  items: AnalysisItem[];
  vagueMatches: VagueTermMatch[];
  brief: DraftBrief;
  questions: ClientQuestion[];
}

export interface SampleRequest {
  id: string;
  title: string;
  channel: string;
  text: string;
}
