import type { AnalysisItem, QuoteVerificationResult } from './types';

function normalizeChar(ch: string): string {
  switch (ch) {
    case '\u2018':
    case '\u2019':
      return "'";
    case '\u201C':
    case '\u201D':
      return '"';
    case '\u2013':
    case '\u2014':
      return '-';
    default:
      return ch.toLowerCase();
  }
}

interface NormalizedWithMap {
  normalized: string;
  origStartMap: number[];
  origEndMap: number[];
}

function buildNormalizedSource(source: string): NormalizedWithMap {
  let normalized = '';
  const origStartMap: number[] = [];
  const origEndMap: number[] = [];

  let i = 0;
  while (i < source.length) {
    if (/\s/.test(source[i])) {
      const wsStart = i;
      while (i < source.length && /\s/.test(source[i])) {
        i++;
      }
      if (normalized.length > 0 && i < source.length) {
        normalized += ' ';
        origStartMap.push(wsStart);
        origEndMap.push(i);
      }
      continue;
    }

    normalized += normalizeChar(source[i]);
    origStartMap.push(i);
    origEndMap.push(i + 1);
    i++;
  }

  return { normalized, origStartMap, origEndMap };
}

function normalizeQuoteText(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/^["'\u201C\u2018]+|["'\u201D\u2019]+$/g, '')
    .trim();

  let out = '';
  let inWs = false;
  for (const ch of trimmed) {
    if (/\s/.test(ch)) {
      if (!inWs && out.length > 0) {
        out += ' ';
        inWs = true;
      }
    } else {
      out += normalizeChar(ch);
      inWs = false;
    }
  }
  return out.trim();
}

/**
 * Deterministic Quote Verifier:
 * Checks whether `quote` is an exact case-sensitive OR normalized verbatim substring
 * of `sourceText`. Never matches empty or punctuation-only strings.
 */
export function verifyVerbatimQuote(
  quote: string | undefined | null,
  sourceText: string,
): QuoteVerificationResult {
  if (!quote || !sourceText) {
    return { verified: false, matchType: 'none', start: -1, end: -1, matchedSubstring: '' };
  }

  const trimmed = quote.trim();
  if (trimmed.length < 2 || !/[a-zA-Z0-9\p{L}\p{N}]/u.test(trimmed)) {
    return { verified: false, matchType: 'none', start: -1, end: -1, matchedSubstring: '' };
  }

  // 1. Exact case-sensitive substring check
  const exactIdx = sourceText.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      verified: true,
      matchType: 'exact',
      start: exactIdx,
      end: exactIdx + trimmed.length,
      matchedSubstring: sourceText.slice(exactIdx, exactIdx + trimmed.length),
    };
  }

  // 2. Normalized verbatim substring check (whitespace, quotes, dashes, case)
  const normQuote = normalizeQuoteText(quote);
  if (normQuote.length < 2 || !/[a-zA-Z0-9\p{L}\p{N}]/u.test(normQuote)) {
    return { verified: false, matchType: 'none', start: -1, end: -1, matchedSubstring: '' };
  }

  const { normalized, origStartMap, origEndMap } = buildNormalizedSource(sourceText);
  const normIdx = normalized.indexOf(normQuote);
  if (normIdx !== -1) {
    const start = origStartMap[normIdx];
    const end = origEndMap[normIdx + normQuote.length - 1];
    return {
      verified: true,
      matchType: 'normalized',
      start,
      end,
      matchedSubstring: sourceText.slice(start, end),
    };
  }

  return { verified: false, matchType: 'none', start: -1, end: -1, matchedSubstring: '' };
}

/**
 * Enforces the non-negotiable grounding rule across all analysis items:
 * - Confirmed items MUST have a verified verbatim quote in `sourceText`.
 *   If verification fails, automatically downgrade to `Unclear` and clear the invalid quote.
 * - Unclear items keep their quote only if it verifies verbatim.
 * - Missing items never claim Confirmed status.
 */
export function verifyAnalysisItems(items: AnalysisItem[], sourceText: string): AnalysisItem[] {
  return items.map((entry) => {
    if (entry.label === 'Missing') {
      return {
        ...entry,
        quote: '',
        quoteVerified: false,
      };
    }

    const check = verifyVerbatimQuote(entry.quote, sourceText);

    if (entry.label === 'Confirmed') {
      if (check.verified) {
        return {
          ...entry,
          quote: check.matchedSubstring,
          quoteVerified: true,
        };
      }
      return {
        ...entry,
        label: 'Unclear',
        quote: '',
        quoteVerified: false,
        verificationNote:
          'Auto-downgraded from Confirmed: no matching verbatim quote was found in the pasted request.',
      };
    }

    // label === 'Unclear'
    if (check.verified) {
      return {
        ...entry,
        quote: check.matchedSubstring,
        quoteVerified: true,
      };
    }

    return {
      ...entry,
      quote: '',
      quoteVerified: false,
      verificationNote: entry.quote
        ? 'Unverified quote removed by Deterministic Quote Verifier.'
        : entry.verificationNote,
    };
  });
}
