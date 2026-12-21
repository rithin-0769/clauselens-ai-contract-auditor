import type { AuditClause } from "./types";

export interface HighlightSpan {
  start: number;
  end: number;
  clause: AuditClause;
}

const SEV_PRIORITY: Record<string, number> = { high: 3, medium: 2, low: 1 };

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findQuoteRange(pageText: string, quote: string): { start: number; end: number } | null {
  if (!quote) return null;
  const direct = pageText.indexOf(quote);
  if (direct >= 0) return { start: direct, end: direct + quote.length };

  // Whitespace-tolerant fallback — still returns exact slice indices in pageText
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return null;
  try {
    const probeWords = words.slice(0, Math.min(words.length, 45));
    const pattern = new RegExp(probeWords.map(escapeRegExp).join("\\s+"));
    const m = pattern.exec(pageText);
    if (m) return { start: m.index, end: m.index + m[0].length };
  } catch {
    return null;
  }
  return null;
}

export function getPageSpans(pageText: string, clausesOnPage: AuditClause[]): HighlightSpan[] {
  const candidates: HighlightSpan[] = [];
  for (const clause of clausesOnPage) {
    const range = findQuoteRange(pageText, clause.exact_quote);
    if (range && range.end - range.start >= 10) {
      candidates.push({ start: range.start, end: range.end, clause });
    }
  }

  // Non-overlapping selection: higher severity & longer quotes win on collision
  candidates.sort(
    (a, b) =>
      (SEV_PRIORITY[b.clause.severity] ?? 0) - (SEV_PRIORITY[a.clause.severity] ?? 0) ||
      b.end - b.start - (a.end - a.start),
  );
  const accepted: HighlightSpan[] = [];
  for (const c of candidates) {
    const collides = accepted.some((a) => c.start < a.end && c.end > a.start);
    if (!collides) accepted.push(c);
  }
  return accepted.sort((a, b) => a.start - b.start);
}
