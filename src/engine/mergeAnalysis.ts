import { DECISION_MAP_DEFINITIONS } from '../data/templates';
import { verifyAnalysisItems } from './quoteVerifier';
import {
  buildDraftBriefFromItems,
  buildQuestionsFromAnalysis,
  runRuleAnalysis,
} from './ruleAnalyzer';
import type { AnalysisItem, AnalysisResult } from './types';

export interface RawAiItem {
  id?: string;
  item?: string;
  label?: string;
  quote?: string;
  reason?: string;
  category?: string;
}

const VALID_CATEGORIES = new Set(DECISION_MAP_DEFINITIONS.map((d) => d.category));

function normalizeCategory(raw: string | undefined): AnalysisItem['category'] {
  if (raw && VALID_CATEGORIES.has(raw as AnalysisItem['category'])) {
    return raw as AnalysisItem['category'];
  }
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('page') || lower.includes('screen')) return 'Pages / Screens';
  if (lower.includes('feature')) return 'Features';
  if (lower.includes('content') || lower.includes('asset') || lower.includes('owner'))
    return 'Content Owner';
  if (lower.includes('time') || lower.includes('dead')) return 'Timeline / Deadline';
  if (lower.includes('revis')) return 'Revisions';
  if (lower.includes('done') || lower.includes('accept') || lower.includes('handoff'))
    return 'Definition of Done';
  return 'Deliverables';
}

function normalizeLabel(raw: string | undefined): AnalysisItem['label'] {
  if (raw === 'Confirmed' || raw === 'Unclear' || raw === 'Missing') {
    return raw;
  }
  const lower = (raw ?? '').toLowerCase();
  if (lower === 'confirmed') return 'Confirmed';
  if (lower === 'unclear') return 'Unclear';
  return 'Missing';
}

/**
 * Combines the deterministic Rule Layer with optional AI Layer items,
 * then passes EVERY item through the Deterministic Quote Verifier.
 */
export function buildMergedAnalysis(
  sourceText: string,
  aiRawItems: RawAiItem[] | null,
  modeUsed: AnalysisResult['modeUsed'],
  fallbackNotice?: string,
): AnalysisResult {
  const { items: ruleItems, vagueMatches } = runRuleAnalysis(sourceText);

  if (!aiRawItems || aiRawItems.length === 0) {
    return {
      analyzedText: sourceText,
      modeUsed,
      fallbackNotice,
      items: ruleItems,
      vagueMatches,
      brief: buildDraftBriefFromItems(ruleItems),
      questions: buildQuestionsFromAnalysis(ruleItems, vagueMatches),
    };
  }

  // Convert and verify AI items first
  const formattedAiItems: AnalysisItem[] = aiRawItems
    .filter((r) => typeof r.item === 'string' && r.item.trim().length > 0)
    .map((r, idx) => ({
      id: r.id && r.id.trim() ? r.id.trim() : `ai-${idx}`,
      item: r.item!.trim(),
      label: normalizeLabel(r.label),
      quote: typeof r.quote === 'string' ? r.quote.trim() : '',
      reason:
        typeof r.reason === 'string' && r.reason.trim()
          ? r.reason.trim()
          : 'Extracted from request text.',
      category: normalizeCategory(r.category),
      source: 'ai' as const,
      quoteVerified: false,
    }));

  const verifiedAi = verifyAnalysisItems(formattedAiItems, sourceText);

  // Merge AI items with Rule items, avoiding duplicate (label + category + quote)
  const merged: AnalysisItem[] = [...verifiedAi];
  const seenKeys = new Set(
    verifiedAi.map(
      (i) => `${i.label}::${i.category}::${(i.quote || i.item).toLowerCase()}`,
    ),
  );

  for (const rItem of ruleItems) {
    // Skip rule Missing if AI already supplied Missing or Confirmed for same category
    if (rItem.label === 'Missing') {
      const categoryCovered = merged.some(
        (m) => m.category === rItem.category && (m.label === 'Confirmed' || m.label === 'Missing'),
      );
      if (categoryCovered) continue;
    }

    const key = `${rItem.label}::${rItem.category}::${(rItem.quote || rItem.item).toLowerCase()}`;
    if (seenKeys.has(key)) continue;

    // Also skip rule Confirmed if AI already confirmed the exact same quote in the same category
    if (
      rItem.label === 'Confirmed' &&
      merged.some(
        (m) =>
          m.label === 'Confirmed' &&
          m.category === rItem.category &&
          m.quote.toLowerCase() === rItem.quote.toLowerCase(),
      )
    ) {
      continue;
    }

    seenKeys.add(key);
    merged.push(rItem);
  }

  // Final verification pass as defense-in-depth
  const finalVerified = verifyAnalysisItems(merged, sourceText);

  return {
    analyzedText: sourceText,
    modeUsed,
    fallbackNotice,
    items: finalVerified,
    vagueMatches,
    brief: buildDraftBriefFromItems(finalVerified),
    questions: buildQuestionsFromAnalysis(finalVerified, vagueMatches),
  };
}
