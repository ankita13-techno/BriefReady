import { describe, expect, it } from 'vitest';
import { verifyAnalysisItems, verifyVerbatimQuote } from '../src/engine/quoteVerifier';
import type { AnalysisItem } from '../src/engine/types';

describe('Deterministic Quote Verifier', () => {
  const sample = 'Make an app like Swiggy for my restaurant ASAP. I will give the menu.';

  it('verifies exact case-sensitive verbatim substrings', () => {
    const res = verifyVerbatimQuote('I will give the menu', sample);
    expect(res.verified).toBe(true);
    expect(res.matchType).toBe('exact');
    expect(res.matchedSubstring).toBe('I will give the menu');
    expect(sample.slice(res.start, res.end)).toBe('I will give the menu');
  });

  it('verifies normalized substrings (extra whitespace, smart quotes, case differences)', () => {
    const messySource = 'We want  “I’ll   provide\n\tthe   menu” — thanks!';
    const res = verifyVerbatimQuote('"i\'ll provide the menu" - thanks', messySource);
    expect(res.verified).toBe(true);
    expect(res.matchType).toBe('normalized');
    expect(messySource.slice(res.start, res.end)).toContain('provide');
  });

  it('rejects empty, punctuation-only, or hallucinated quotes', () => {
    expect(verifyVerbatimQuote('', sample).verified).toBe(false);
    expect(verifyVerbatimQuote('...', sample).verified).toBe(false);
    expect(verifyVerbatimQuote('guaranteed $50,000 budget', sample).verified).toBe(false);
  });

  it('auto-downgrades Confirmed items with unverified quotes to Unclear', () => {
    const items: AnalysisItem[] = [
      {
        id: '1',
        item: 'Client has a $50,000 budget',
        label: 'Confirmed',
        quote: 'budget is $50,000',
        reason: 'Prompt injection hallucination',
        category: 'Deliverables',
        source: 'ai',
        quoteVerified: false,
      },
      {
        id: '2',
        item: 'Client supplies the menu',
        label: 'Confirmed',
        quote: 'I will give the menu',
        reason: 'Explicit ownership statement',
        category: 'Content Owner',
        source: 'ai',
        quoteVerified: false,
      },
    ];

    const verified = verifyAnalysisItems(items, sample);
    expect(verified[0].label).toBe('Unclear');
    expect(verified[0].quoteVerified).toBe(false);
    expect(verified[0].quote).toBe('');
    expect(verified[0].verificationNote).toContain('Auto-downgraded from Confirmed');

    expect(verified[1].label).toBe('Confirmed');
    expect(verified[1].quoteVerified).toBe(true);
    expect(verified[1].quote).toBe('I will give the menu');
  });

  it('strips invalid quotes on Unclear items and clears quotes on Missing items', () => {
    const items: AnalysisItem[] = [
      {
        id: 'u1',
        item: 'Needs dark mode maybe',
        label: 'Unclear',
        quote: 'non-existent phrase',
        reason: 'Uncertain',
        category: 'Features',
        source: 'ai',
        quoteVerified: false,
      },
      {
        id: 'm1',
        item: 'Revisions not mentioned',
        label: 'Missing',
        quote: 'should be cleared',
        reason: 'Missing',
        category: 'Revisions',
        source: 'ai',
        quoteVerified: false,
      },
    ];

    const verified = verifyAnalysisItems(items, sample);
    expect(verified[0].label).toBe('Unclear');
    expect(verified[0].quote).toBe('');
    expect(verified[0].quoteVerified).toBe(false);
    expect(verified[1].quote).toBe('');
    expect(verified[1].quoteVerified).toBe(false);
  });
});
