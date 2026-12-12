import type {
  AssumptionItem,
  BriefCategory,
  BriefFields,
  ChecklistItem,
  ClientQuestion,
  DraftBrief,
  QuestionPriority,
} from '../engine/types';

export interface DecisionMapEntry {
  category: BriefCategory;
  fieldKey: keyof BriefFields;
  shortLabel: string;
  description: string;
}

export const DECISION_MAP_DEFINITIONS: DecisionMapEntry[] = [
  {
    category: 'Deliverables',
    fieldKey: 'deliverables',
    shortLabel: 'Deliverables',
    description: 'Exact files, formats, or product being produced',
  },
  {
    category: 'Pages / Screens',
    fieldKey: 'pagesScreens',
    shortLabel: 'Pages / Screens',
    description: 'Explicit page count, screen list, or asset variants',
  },
  {
    category: 'Features',
    fieldKey: 'keyFeatures',
    shortLabel: 'Features',
    description: 'Confirmed functional capabilities and integrations',
  },
  {
    category: 'Content Owner',
    fieldKey: 'contentAssetOwner',
    shortLabel: 'Content Owner',
    description: 'Who provides copy, images, menu, branding, or data',
  },
  {
    category: 'Timeline / Deadline',
    fieldKey: 'timelineDeadline',
    shortLabel: 'Timeline / Deadline',
    description: 'Specific target date, milestones, or review window',
  },
  {
    category: 'Revisions',
    fieldKey: 'revisions',
    shortLabel: 'Revisions',
    description: 'Number of revision rounds or feedback process',
  },
  {
    category: 'Definition of Done',
    fieldKey: 'definitionOfDone',
    shortLabel: 'Definition of Done',
    description: 'Handoff format, launch criteria, or sign-off rule',
  },
];

export const TO_BE_CONFIRMED = 'To be confirmed';

export const KNOWN_LIMITS_POINTS: string[] = [
  'BriefReady only reads what was written in the pasted request — it cannot know unspoken client intent, budget, or internal context.',
  'Very short, heavily abbreviated, or non-English messages may return fewer extracted points.',
  'AI output (when enabled) is filtered through the Deterministic Quote Verifier; unverified claims are never marked Confirmed.',
  'This output is a working drafting aid only — not legal advice, a formal statement of work, or a binding contract.',
];

export const MAX_REQUEST_LENGTH = 6000;

export function formatBriefAsText(brief: DraftBrief, assumptions: AssumptionItem[] = []): string {
  const lines: string[] = [
    'DRAFT BRIEF — REVIEW BEFORE SENDING',
    '==================================',
    `Deliverables: ${brief.fields.deliverables || TO_BE_CONFIRMED}`,
    `Pages / Screens: ${brief.fields.pagesScreens || TO_BE_CONFIRMED}`,
    `Key Features: ${brief.fields.keyFeatures || TO_BE_CONFIRMED}`,
    `Content & Asset Owner: ${brief.fields.contentAssetOwner || TO_BE_CONFIRMED}`,
    `Timeline / Deadline: ${brief.fields.timelineDeadline || TO_BE_CONFIRMED}`,
    `Revisions: ${brief.fields.revisions || TO_BE_CONFIRMED}`,
    `Definition of "Done": ${brief.fields.definitionOfDone || TO_BE_CONFIRMED}`,
  ];

  if (assumptions.length > 0) {
    lines.push('', 'WORKING ASSUMPTIONS (NEEDS CLIENT APPROVAL)');
    assumptions.forEach((a, i) => {
      lines.push(`${i + 1}. [${a.category}] ${a.text} (${a.tag})`);
    });
  }

  lines.push('', 'Note: Drafting aid only — unconfirmed items are marked "To be confirmed".');
  return lines.join('\n');
}

export function formatChecklistAsText(checklist: ChecklistItem[]): string {
  const lines: string[] = [
    'DELIVERABLES & SCOPE CHECKLIST (DRAFT — REVIEW BEFORE SENDING)',
    '==============================================================',
  ];

  checklist.forEach((item) => {
    const marker = item.status === 'Confirmed' ? '[x] CONFIRMED' : '[ ] TO BE CONFIRMED';
    lines.push(`${marker} (${item.category}): ${item.text}`);
  });

  return lines.join('\n');
}

export function formatQuestionsAsText(questions: ClientQuestion[]): string {
  const groups: QuestionPriority[] = ['Blocker', 'Important', 'Nice to know'];
  const lines: string[] = [
    'CLIENT CLARIFICATION QUESTIONS (DRAFT — REVIEW BEFORE SENDING)',
    '==============================================================',
  ];

  let anyAdded = false;
  groups.forEach((priority) => {
    const matching = questions.filter((q) => q.priority === priority);
    if (matching.length > 0) {
      anyAdded = true;
      lines.push('', `${priority.toUpperCase()}:`);
      matching.forEach((q, idx) => {
        lines.push(`${idx + 1}. [${q.category}] ${q.text}`);
      });
    }
  });

  if (!anyAdded) {
    lines.push('No open client questions listed.');
  }

  return lines.join('\n');
}

export function formatAllAsText(
  brief: DraftBrief,
  questions: ClientQuestion[],
  assumptions: AssumptionItem[] = [],
): string {
  return [
    formatBriefAsText(brief, assumptions),
    '',
    formatChecklistAsText(brief.checklist),
    '',
    formatQuestionsAsText(questions),
  ].join('\n');
}
