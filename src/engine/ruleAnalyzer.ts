import { VAGUE_TERM_LEXICON } from '../data/lexicon';
import { DECISION_MAP_DEFINITIONS, TO_BE_CONFIRMED } from '../data/templates';
import { verifyAnalysisItems } from './quoteVerifier';
import type {
  AnalysisItem,
  BriefCategory,
  BriefFields,
  ChecklistItem,
  ClientQuestion,
  DraftBrief,
  QuestionPriority,
  VagueTermMatch,
} from './types';

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Scans pasted client text for vague / subjective terms using VAGUE_TERM_LEXICON.
 * Deduplicates overlapping matches so each verbatim phrase is flagged cleanly.
 */
export function scanVagueTerms(sourceText: string): VagueTermMatch[] {
  const matches: VagueTermMatch[] = [];
  const occupied: Array<{ start: number; end: number }> = [];

  const overlaps = (start: number, end: number) =>
    occupied.some((r) => Math.max(r.start, start) < Math.min(r.end, end));

  let idx = 0;
  for (const entry of VAGUE_TERM_LEXICON) {
    const flags = entry.pattern.flags.includes('g')
      ? entry.pattern.flags
      : `${entry.pattern.flags}g`;
    const regex = new RegExp(entry.pattern.source, flags);

    for (const match of sourceText.matchAll(regex)) {
      const start = match.index ?? -1;
      if (start < 0) continue;
      const matchedText = match[0];
      const end = start + matchedText.length;
      if (overlaps(start, end)) continue;

      occupied.push({ start, end });
      matches.push({
        id: `vague-${idx++}`,
        term: entry.term,
        matchedText,
        start,
        end,
        category: entry.category,
        explanation: entry.explanation,
        options: entry.options,
        suggestedQuestion: entry.suggestedQuestion,
        dismissed: false,
      });
    }
  }

  return matches.sort((a, b) => a.start - b.start);
}

interface PatternSpec {
  regex: RegExp;
  category: BriefCategory;
  buildItem: (matchText: string) => string;
  reason: string;
}

const CONFIRMED_PATTERNS: PatternSpec[] = [
  // Deliverables
  {
    regex: /\b(landing page|website|web\s*app|mobile\s*app|ios\s*app|android\s*app|app|logo|social media kit|brand\s*kit|brand identity|brochure|pitch deck|dashboard|e-?commerce store|online store|portfolio(?:\s+website)?|newsletter|email template|shopify store|wordpress site)\b/gi,
    category: 'Deliverables',
    buildItem: (m) => `Requested deliverable: ${m.trim()}`,
    reason: 'Explicitly named deliverable in the client message.',
  },
  // Domain / business context tied to deliverable
  {
    regex: /\bfor\s+(?:my|our|a|the)\s+(restaurant|cafe|bakery|clinic|agency|salon|shop|store|startup|studio|business|brand|podcast|event)\b/gi,
    category: 'Deliverables',
    buildItem: (m) => `Project context: ${m.trim()}`,
    reason: 'Client specified the business or domain context.',
  },
  // Pages / Screens explicit counts or named pages
  {
    regex: /\b(\d+\s*[-–]?\s*(?:pages?|screens?|views?|sections?|slides?|posts?|banners?|templates?))\b/gi,
    category: 'Pages / Screens',
    buildItem: (m) => `Specified quantity: ${m.trim()}`,
    reason: 'Explicit page, screen, or asset count stated by the client.',
  },
  {
    regex: /\b(home\s*page|about\s*page|pricing\s*page|checkout\s*page|admin\s*panel|contact\s*page)\b/gi,
    category: 'Pages / Screens',
    buildItem: (m) => `Named page/view: ${m.trim()}`,
    reason: 'Client explicitly named this page or screen.',
  },
  // Features
  {
    regex: /\b(contact form|booking(?:\s+system)?|online ordering|menu|cart|checkout|payment(?:\s+gateway)?|stripe|razorpay|paypal|login|sign\s*up|authentication|search|filter|blog|cms|analytics|notifications?|chat|calendar|map|tracking|dark mode|multi-?language)\b/gi,
    category: 'Features',
    buildItem: (m) => `Requested feature/element: ${m.trim()}`,
    reason: 'Explicitly mentioned feature or functional element.',
  },
  // Content / Asset Owner
  {
    regex: /\b((?:i|we)(?:'ll|\s+will|\s+can)?\s+(?:give|provide|send|share|supply|upload|have)\s+(?:the\s+|all\s+|our\s+)?(?:menu|copy|text|content|photos?|images?|pictures?|logo|assets?|branding|videos?|data|csv|spreadsheet)[^.!?\n]{0,40})/gi,
    category: 'Content Owner',
    buildItem: (m) => `Client asset ownership: ${m.trim()}`,
    reason: 'Client explicitly stated what content or assets they will provide.',
  },
  {
    regex: /\b(you(?:'ll|\s+will)?\s+(?:write|create|source|provide)\s+(?:the\s+)?(?:copy|text|content|images?|photos?)[^.!?\n]{0,30})/gi,
    category: 'Content Owner',
    buildItem: (m) => `Provider asset ownership: ${m.trim()}`,
    reason: 'Client stated they expect the freelancer/team to provide this content.',
  },
  // Timeline / Deadline (concrete day/date/duration references)
  {
    regex: /\b(by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next\s+week|end\s+of\s+(?:the\s+)?(?:week|month)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*\d{4})?|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})|within\s+\d+\s+(?:days?|weeks?|months?)|in\s+\d+\s+(?:days?|weeks?|months?))\b/gi,
    category: 'Timeline / Deadline',
    buildItem: (m) => `Target timeframe mentioned: ${m.trim()}`,
    reason: 'Client mentioned a specific day, date, or duration window.',
  },
  // Revisions
  {
    regex: /\b(\d+\s+(?:rounds?\s+of\s+)?revisions?|unlimited revisions?|one revision|two revisions?)\b/gi,
    category: 'Revisions',
    buildItem: (m) => `Revision expectation: ${m.trim()}`,
    reason: 'Explicit mention of revision rounds.',
  },
  // Definition of Done / Handoff formats
  {
    regex: /\b(figma(?:\s+files?)?|source\s+code|github(?:\s+repo)?|deployed(?:\s+to\s+\w+)?|live\s+on\s+(?:vercel|netlify|shopify|wordpress|our domain)|svg|png|pdf|print-ready|ready\s+to\s+launch)\b/gi,
    category: 'Definition of Done',
    buildItem: (m) => `Handoff / completion detail: ${m.trim()}`,
    reason: 'Client specified a file format, platform, or completion state.',
  },
];

const MISSING_TEMPLATES: Record<
  BriefCategory,
  { item: string; reason: string; priority: QuestionPriority; question: string }
> = {
  Deliverables: {
    item: 'Exact final deliverables and formats not confirmed',
    reason: 'No specific deliverable artifact or file format was confirmed in the message.',
    priority: 'Blocker',
    question: 'What exact final deliverables and file formats do you need at handoff?',
  },
  'Pages / Screens': {
    item: 'Exact list or count of pages / screens not specified',
    reason: 'The message does not confirm how many pages, screens, or size variants are needed.',
    priority: 'Blocker',
    question: 'Which specific pages, screens, or asset sizes/variants need to be included?',
  },
  Features: {
    item: 'Core functional scope and integrations not specified',
    reason: 'No concrete functional requirements, user flows, or third-party integrations are listed.',
    priority: 'Blocker',
    question: 'What are the must-have features or actions a user must complete in v1?',
  },
  'Content Owner': {
    item: 'Owner for copy, images, branding, and data not confirmed',
    reason: 'It is unclear who will supply final text, photos, brand assets, or product data.',
    priority: 'Blocker',
    question: 'Who is responsible for supplying final copy, images, logo/brand assets, and any required data?',
  },
  'Timeline / Deadline': {
    item: 'Confirmed calendar deadline and review turnaround missing',
    reason: 'No fixed calendar date, timezone, or client feedback turnaround window was provided.',
    priority: 'Blocker',
    question: 'What is your target launch or delivery date (with timezone), and how fast can you review drafts?',
  },
  Revisions: {
    item: 'Number of revision rounds not agreed',
    reason: 'The request does not mention how many rounds of feedback/revisions are included.',
    priority: 'Important',
    question: 'Does 2 rounds of revisions on agreed milestones work for you, or do you expect a different feedback process?',
  },
  'Definition of Done': {
    item: 'Definition of "Done" / sign-off & handoff criteria missing',
    reason: 'No acceptance criteria, supported devices/browsers, or deployment handoff target was stated.',
    priority: 'Nice to know',
    question: 'What needs to be true for you to consider the project complete (e.g., live deployment, source files, mobile check)?',
  },
};

export function runRuleAnalysis(sourceText: string): {
  items: AnalysisItem[];
  vagueMatches: VagueTermMatch[];
} {
  const items: AnalysisItem[] = [];
  const seenQuotes = new Set<string>();
  let itemIdx = 0;

  // 1. Confirmed pattern extraction (always using exact matched substring as quote)
  for (const spec of CONFIRMED_PATTERNS) {
    const flags = spec.regex.flags.includes('g') ? spec.regex.flags : `${spec.regex.flags}g`;
    const regex = new RegExp(spec.regex.source, flags);

    for (const match of sourceText.matchAll(regex)) {
      const rawQuote = match[0].trim();
      const dedupeKey = `${spec.category}::${rawQuote.toLowerCase()}`;
      if (!rawQuote || seenQuotes.has(dedupeKey)) continue;
      seenQuotes.add(dedupeKey);

      items.push({
        id: makeId('rule-conf', itemIdx++),
        item: spec.buildItem(rawQuote),
        label: 'Confirmed',
        quote: rawQuote,
        reason: spec.reason,
        category: spec.category,
        source: 'rule',
        quoteVerified: true,
      });
    }
  }

  // 2. Vague-term Radar -> Unclear items with exact verbatim quote
  const vagueMatches = scanVagueTerms(sourceText);
  for (const vm of vagueMatches) {
    items.push({
      id: makeId('rule-unclear', itemIdx++),
      item: `Ambiguous term "${vm.matchedText}" (${vm.term}) needs clarification`,
      label: 'Unclear',
      quote: vm.matchedText,
      reason: vm.explanation,
      category: vm.category,
      source: 'rule',
      quoteVerified: true,
    });
  }

  // 3. Check if day-of-week deadline like "by Friday" needs exact date clarification
  const dayOnlyMatch = sourceText.match(/\bby\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow)\b/i);
  if (dayOnlyMatch) {
    items.push({
      id: makeId('rule-unclear', itemIdx++),
      item: `Day reference "${dayOnlyMatch[0]}" lacks exact calendar date & timezone`,
      label: 'Unclear',
      quote: dayOnlyMatch[0],
      reason: 'A weekday or relative day can mean this week or next week and omits cutoff time/timezone.',
      category: 'Timeline / Deadline',
      source: 'rule',
      quoteVerified: true,
    });
  }

  // 4. Verify all rule items through the Deterministic Quote Verifier
  const verifiedItems = verifyAnalysisItems(items, sourceText);

  // 5. Add Missing items for any core Decision Map category that has no Confirmed item
  const confirmedCategories = new Set(
    verifiedItems.filter((i) => i.label === 'Confirmed').map((i) => i.category),
  );

  for (const def of DECISION_MAP_DEFINITIONS) {
    if (!confirmedCategories.has(def.category)) {
      const template = MISSING_TEMPLATES[def.category];
      verifiedItems.push({
        id: makeId('rule-miss', itemIdx++),
        item: template.item,
        label: 'Missing',
        quote: '',
        reason: template.reason,
        category: def.category,
        source: 'rule',
        quoteVerified: false,
      });
    }
  }

  return { items: verifiedItems, vagueMatches };
}

/**
 * Builds the editable Draft Brief & Deliverables Checklist strictly from Confirmed items.
 * Any category without at least one Confirmed item MUST display "To be confirmed".
 */
export function buildDraftBriefFromItems(items: AnalysisItem[]): DraftBrief {
  const confirmedByCategory = new Map<BriefCategory, AnalysisItem[]>();

  for (const item of items) {
    if (item.label !== 'Confirmed') continue;
    const list = confirmedByCategory.get(item.category) ?? [];
    list.push(item);
    confirmedByCategory.set(item.category, list);
  }

  const fieldValue = (category: BriefCategory): string => {
    const confirmed = confirmedByCategory.get(category);
    if (!confirmed || confirmed.length === 0) {
      return TO_BE_CONFIRMED;
    }
    return confirmed.map((c) => c.item).join('; ');
  };

  const fields: BriefFields = {
    deliverables: fieldValue('Deliverables'),
    pagesScreens: fieldValue('Pages / Screens'),
    keyFeatures: fieldValue('Features'),
    contentAssetOwner: fieldValue('Content Owner'),
    timelineDeadline: fieldValue('Timeline / Deadline'),
    revisions: fieldValue('Revisions'),
    definitionOfDone: fieldValue('Definition of Done'),
  };

  const checklist: ChecklistItem[] = DECISION_MAP_DEFINITIONS.map((def, idx) => {
    const confirmed = confirmedByCategory.get(def.category);
    if (confirmed && confirmed.length > 0) {
      return {
        id: `chk-${idx}`,
        category: def.category,
        text: confirmed.map((c) => c.item).join('; '),
        status: 'Confirmed',
        quote: confirmed[0].quote,
      };
    }
    return {
      id: `chk-${idx}`,
      category: def.category,
      text: `${def.shortLabel}: ${TO_BE_CONFIRMED}`,
      status: 'To be confirmed',
    };
  });

  return { fields, checklist };
}

function priorityForCategory(category: BriefCategory, label: 'Unclear' | 'Missing'): QuestionPriority {
  if (
    category === 'Deliverables' ||
    category === 'Pages / Screens' ||
    category === 'Features' ||
    category === 'Timeline / Deadline' ||
    (category === 'Content Owner' && label === 'Missing')
  ) {
    return 'Blocker';
  }
  if (category === 'Revisions' || category === 'Content Owner') {
    return 'Important';
  }
  return 'Nice to know';
}

export function buildQuestionsFromAnalysis(
  items: AnalysisItem[],
  vagueMatches: VagueTermMatch[],
): ClientQuestion[] {
  const questions: ClientQuestion[] = [];
  const seenKeys = new Set<string>();
  let qIdx = 0;

  // Questions from Vague-Word Radar first (actionable & grounded in matched text)
  for (const vm of vagueMatches) {
    if (vm.dismissed) continue;
    const key = `vague::${vm.category}::${vm.term}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const text = vm.selectedOption
      ? `For "${vm.matchedText}", does "${vm.selectedOption}" match what you had in mind?`
      : vm.suggestedQuestion;

    questions.push({
      id: `q-vague-${qIdx++}`,
      text,
      priority: priorityForCategory(vm.category, 'Unclear'),
      category: vm.category,
      fromVagueMatchId: vm.id,
    });
  }

  // Questions from Unclear & Missing items
  for (const item of items) {
    if (item.label === 'Confirmed') continue;
    // Avoid duplicating vague-match question if one already covers this category+term
    const hasVagueForCategory = vagueMatches.some(
      (vm) => !vm.dismissed && vm.category === item.category && item.quote && vm.matchedText.toLowerCase() === item.quote.toLowerCase(),
    );
    if (hasVagueForCategory) continue;

    const template = MISSING_TEMPLATES[item.category];
    let qText = template.question;
    if (item.label === 'Unclear' && item.quote) {
      qText = `Could you clarify "${item.quote}" — ${item.item.charAt(0).toLowerCase() + item.item.slice(1)}?`;
    } else if (item.source === 'ai') {
      qText = `Could you confirm: ${item.item}?`;
    }

    const dedupeKey = `${item.category}::${qText.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    questions.push({
      id: `q-item-${qIdx++}`,
      text: qText,
      priority:
        item.label === 'Missing'
          ? template.priority
          : priorityForCategory(item.category, 'Unclear'),
      category: item.category,
      sourceItemId: item.id,
    });
  }

  const order: Record<QuestionPriority, number> = {
    Blocker: 0,
    Important: 1,
    'Nice to know': 2,
  };

  return questions.sort((a, b) => order[a.priority] - order[b.priority]);
}
