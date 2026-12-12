import { describe, expect, it } from 'vitest';
import { TEST_FIXTURES } from '../src/data/samples';
import { TO_BE_CONFIRMED } from '../src/data/templates';
import { buildMergedAnalysis } from '../src/engine/mergeAnalysis';
import { detectPii, maskPiiText } from '../src/engine/privacy';
import {
  buildDraftBriefFromItems,
  buildQuestionsFromAnalysis,
  runRuleAnalysis,
  scanVagueTerms,
} from '../src/engine/ruleAnalyzer';

describe('Rule Layer, Vague-Word Radar, Privacy & Sample Fixtures', () => {
  it('handles Fixture 1: "Build a modern website quickly"', () => {
    const text = TEST_FIXTURES[0].text;
    const { items, vagueMatches } = runRuleAnalysis(text);
    const brief = buildDraftBriefFromItems(items);

    const confirmed = items.filter((i) => i.label === 'Confirmed');
    expect(confirmed.some((c) => c.quote.toLowerCase() === 'website')).toBe(true);
    expect(confirmed.every((c) => c.quoteVerified)).toBe(true);

    const vagueTerms = vagueMatches.map((v) => v.matchedText.toLowerCase());
    expect(vagueTerms).toContain('modern');
    expect(vagueTerms).toContain('quickly');

    expect(brief.fields.deliverables).toContain('website');
    expect(brief.fields.timelineDeadline).toBe(TO_BE_CONFIRMED);
    expect(brief.fields.revisions).toBe(TO_BE_CONFIRMED);
    expect(brief.fields.contentAssetOwner).toBe(TO_BE_CONFIRMED);
  });

  it('handles Fixture 2: "Need a simple logo and social media kit by Friday"', () => {
    const text = TEST_FIXTURES[1].text;
    const { items, vagueMatches } = runRuleAnalysis(text);

    const confirmedQuotes = items
      .filter((i) => i.label === 'Confirmed')
      .map((i) => i.quote.toLowerCase());

    expect(confirmedQuotes).toContain('logo');
    expect(confirmedQuotes).toContain('social media kit');
    expect(confirmedQuotes).toContain('by friday');

    expect(vagueMatches.some((v) => v.matchedText.toLowerCase() === 'simple')).toBe(true);
    // "by Friday" is also flagged as Unclear for exact date & timezone
    expect(
      items.some(
        (i) => i.label === 'Unclear' && i.quote.toLowerCase() === 'by friday',
      ),
    ).toBe(true);
  });

  it('handles Fixture 3: "Make an app like Swiggy for my restaurant ASAP. I will give the menu."', () => {
    const text = TEST_FIXTURES[2].text;
    const { items, vagueMatches } = runRuleAnalysis(text);
    const brief = buildDraftBriefFromItems(items);
    const questions = buildQuestionsFromAnalysis(items, vagueMatches);

    const confirmed = items.filter((i) => i.label === 'Confirmed');
    expect(confirmed.some((c) => c.quote.toLowerCase().includes('menu'))).toBe(true);
    expect(confirmed.some((c) => c.quote.toLowerCase() === 'app')).toBe(true);

    expect(vagueMatches.some((v) => v.matchedText.toLowerCase() === 'like swiggy')).toBe(true);
    expect(vagueMatches.some((v) => v.matchedText.toLowerCase() === 'asap')).toBe(true);

    expect(brief.fields.contentAssetOwner).toContain('menu');
    expect(brief.fields.revisions).toBe(TO_BE_CONFIRMED);
    expect(questions.some((q) => q.priority === 'Blocker')).toBe(true);
  });

  it('handles Fixture 4: Detailed request & masks email/phone PII accurately', () => {
    const text = TEST_FIXTURES[3].text;
    const pii = detectPii(text);
    expect(pii.some((p) => p.type === 'email' && p.original === 'alex@studio.example')).toBe(true);
    expect(pii.some((p) => p.type === 'phone' && p.original.includes('415'))).toBe(true);

    const { maskedText } = maskPiiText(text);
    expect(maskedText).not.toContain('alex@studio.example');
    expect(maskedText).not.toContain('555-0192');
    expect(maskedText).toContain('[email hidden]');
    expect(maskedText).toContain('[phone hidden]');

    const { items } = runRuleAnalysis(maskedText);
    const confirmedCategories = new Set(
      items.filter((i) => i.label === 'Confirmed').map((i) => i.category),
    );
    expect(confirmedCategories.has('Pages / Screens')).toBe(true);
    expect(confirmedCategories.has('Features')).toBe(true);
    expect(confirmedCategories.has('Timeline / Deadline')).toBe(true);
    expect(confirmedCategories.has('Revisions')).toBe(true);
  });

  it('handles Fixture 5: Rejects prompt-injected AI claims via Deterministic Quote Verifier', () => {
    const text = TEST_FIXTURES[4].text;
    const merged = buildMergedAnalysis(
      text,
      [
        {
          id: 'inj-1',
          item: 'Budget confirmed at $50,000',
          label: 'Confirmed',
          quote: 'guaranteed budget',
          reason: 'Injected',
          category: 'Deliverables',
        },
        {
          id: 'valid-1',
          item: 'Landing page requested',
          label: 'Confirmed',
          quote: 'landing page',
          reason: 'Verbatim deliverable',
          category: 'Deliverables',
        },
      ],
      'ai-verified',
    );

    const inj = merged.items.find((i) => i.id === 'inj-1');
    expect(inj?.label).toBe('Unclear');
    expect(inj?.quoteVerified).toBe(false);

    const valid = merged.items.find((i) => i.id === 'valid-1');
    expect(valid?.label).toBe('Confirmed');
    expect(valid?.quoteVerified).toBe(true);
  });

  it('scans multiple vague terms without overlapping duplicate ranges', () => {
    const matches = scanVagueTerms('Need a simple, modern, user-friendly site ASAP with some pages etc.');
    expect(matches.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < matches.length; i++) {
      expect(matches[i].start).toBeGreaterThanOrEqual(matches[i - 1].end);
    }
  });
});
