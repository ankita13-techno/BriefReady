import type { BriefCategory } from '../engine/types';

export interface LexiconEntry {
  term: string;
  pattern: RegExp;
  category: BriefCategory;
  explanation: string;
  options: string[];
  suggestedQuestion: string;
}

export const VAGUE_TERM_LEXICON: LexiconEntry[] = [
  {
    term: 'ASAP',
    pattern: /\basap\b/gi,
    category: 'Timeline / Deadline',
    explanation: '"ASAP" means different things to different clients (tomorrow vs. next month) and hides hard launch dates.',
    options: ['3 days', '1 week', '2 weeks', 'Fixed date'],
    suggestedQuestion: 'What exact calendar date do you need this delivered (e.g., 3 days, 1 week, 2 weeks, or a fixed launch date)?',
  },
  {
    term: 'quickly',
    pattern: /\b(quickly|quick|fast|soon|soonish|urgent|urgently|right away)\b/gi,
    category: 'Timeline / Deadline',
    explanation: 'Urgency words do not specify a target delivery date or review turnaround time.',
    options: ['3 days', '1 week', '2 weeks', 'Fixed date'],
    suggestedQuestion: 'What exact target date are you aiming for, and how quickly can your team review drafts?',
  },
  {
    term: 'like Swiggy / Uber / clone',
    pattern: /\b(like\s+(?:swiggy|zomato|uber|airbnb|amazon|instagram|netflix|shopify|notion|spotify)|similar to\s+[a-z0-9]+|clone)\b/gi,
    category: 'Features',
    explanation: 'Referencing a large commercial platform implies dozens of hidden features (payments, live tracking, admin panels, notifications).',
    options: ['Menu + order inquiry only', 'Online cart & checkout', 'Live rider tracking + accounts', 'MVP feature list first'],
    suggestedQuestion: 'Which exact workflows from that reference app are essential for v1 (e.g., browse + order form, full checkout, or user accounts)?',
  },
  {
    term: 'modern',
    pattern: /\b(modern|fresh|sleek|trendy|cutting-edge|next-gen|cool)\b/gi,
    category: 'Definition of Done',
    explanation: 'Subjective visual adjectives cannot be verified without reference examples or brand guidelines.',
    options: ['Minimalist / editorial', 'Bold / high-contrast', 'Corporate / clean', 'Share 2–3 reference links'],
    suggestedQuestion: 'Could you share 2–3 visual reference links or brand guidelines showing the style you have in mind?',
  },
  {
    term: 'simple',
    pattern: /\b(simple|basic|minimal|lightweight|easy|small)\b/gi,
    category: 'Deliverables',
    explanation: '"Simple" often masks differing expectations around scope, customisation, and edge-case handling.',
    options: ['1-page / single concept', 'Core essentials only', 'Template-based', 'Custom design'],
    suggestedQuestion: 'What is the minimum set of deliverables you expect included in a "simple" version?',
  },
  {
    term: 'clean / nice / professional',
    pattern: /\b(clean|nice|good|great|professional|polished|user-friendly|intuitive)\b/gi,
    category: 'Definition of Done',
    explanation: 'Quality adjectives do not define acceptance criteria or device/browser expectations.',
    options: ['Mobile + desktop responsive', 'Brand-matched UI', 'WCAG accessible', 'Matches approved wireframe'],
    suggestedQuestion: 'What specific criteria will make you feel the final result is ready to approve and launch?',
  },
  {
    term: 'some / few / etc.',
    pattern: /\b(some\s+pages|a\s+few\s+(?:pages|screens|features|edits)|and\s+more|and\s+all|etc\.?|stuff)\b/gi,
    category: 'Pages / Screens',
    explanation: 'Open-ended quantities leave the exact number of pages, screens, or items undefined.',
    options: ['1–3 pages/screens', '4–6 pages/screens', '7–10 pages/screens', 'Exact list to follow'],
    suggestedQuestion: 'Can you list the exact pages, screens, or items you want included so nothing is missed?',
  },
  {
    term: 'affordable / budget-friendly',
    pattern: /\b(affordable|cheap|budget-friendly|reasonable price|low cost)\b/gi,
    category: 'Deliverables',
    explanation: 'Price adjectives do not tell us the target budget range or whether scope should be phased.',
    options: ['Phase 1 MVP only', 'Fixed budget range', 'Need tiered options'],
    suggestedQuestion: 'Do you have a target budget range or should we break the scope into a Phase 1 MVP and later add-ons?',
  },
  {
    term: 'flexible / whenever',
    pattern: /\b(flexible|whenever|no rush|up to you)\b/gi,
    category: 'Timeline / Deadline',
    explanation: 'Open timelines can still stall without agreed check-in milestones and a target completion window.',
    options: ['Within 2 weeks', 'Within 1 month', 'Milestone-based'],
    suggestedQuestion: 'Even with a flexible timeline, what target completion window works best for you?',
  },
];
