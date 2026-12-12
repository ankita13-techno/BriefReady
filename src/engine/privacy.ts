import type { PiiMatch } from './types';

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Matches international or local phone numbers with at least 7 digits, avoiding simple 4-digit years or small numbers
const PHONE_REGEX = /(?:(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]?\d{3,4}|\+\d{7,15})\b/g;

export function detectPii(text: string): PiiMatch[] {
  const matches: PiiMatch[] = [];
  const occupied: Array<{ start: number; end: number }> = [];

  const overlaps = (start: number, end: number) =>
    occupied.some((r) => Math.max(r.start, start) < Math.min(r.end, end));

  for (const match of text.matchAll(EMAIL_REGEX)) {
    const start = match.index ?? -1;
    if (start < 0) continue;
    const original = match[0];
    const end = start + original.length;
    occupied.push({ start, end });
    matches.push({
      type: 'email',
      original,
      masked: '[email hidden]',
      start,
      end,
    });
  }

  for (const match of text.matchAll(PHONE_REGEX)) {
    const start = match.index ?? -1;
    if (start < 0) continue;
    const original = match[0];
    const digitsOnly = original.replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) continue;
    const end = start + original.length;
    if (overlaps(start, end)) continue;
    occupied.push({ start, end });
    matches.push({
      type: 'phone',
      original,
      masked: '[phone hidden]',
      start,
      end,
    });
  }

  return matches.sort((a, b) => a.start - b.start);
}

export function maskPiiText(text: string): { maskedText: string; matches: PiiMatch[] } {
  const matches = detectPii(text);
  if (matches.length === 0) {
    return { maskedText: text, matches: [] };
  }

  let cursor = 0;
  let maskedText = '';
  for (const m of matches) {
    maskedText += text.slice(cursor, m.start) + m.masked;
    cursor = m.end;
  }
  maskedText += text.slice(cursor);

  return { maskedText, matches };
}
