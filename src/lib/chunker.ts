import type { Chunk } from "./types";

interface Span {
  start: number;
  end: number;
  section: string;
}

const HEADER_PATTERNS: RegExp[] = [
  // "Section 4.2 ..." / "SECTION 4 ..." / "§ 4 ..."
  /^[ \t]*(?:Section\s+|SECTION\s+|§\s*)(\d{1,2}(?:\.\d{1,2})?)[.:)?]?\s*[^\n]*/gm,
  // "1. TERM OF LEASE" / "12. Non-Compete and Non-Solicitation"
  /^[ \t]*(\d{1,2})\.\s+([A-Z][^\n]{1,130})$/gm,
  // "4.2 Early Termination" decimal outline style
  /^[ \t]*(\d{1,2}\.\d{1,2})\s+([A-Z][^\n]{1,130})$/gm,
  // Roman numeral article headers
  /^[ \t]*(?:ARTICLE|Article)\s+([IVX]{1,6}|\d{1,2})[.:—\-\s]+([^\n]{1,120})/gm,
];

function findHeaderSpans(page: string): { start: number; lineEnd: number; label: string }[] {
  const hits: { start: number; lineEnd: number; label: string; prio: number }[] = [];
  HEADER_PATTERNS.forEach((base, prio) => {
    const re = new RegExp(base.source, "gm");
    let m: RegExpExecArray | null;
    while ((m = re.exec(page)) !== null) {
      if (m[0].trim().length === 0) continue;
      // Skip dates like "1. September..." handled by uppercase check; skip money decimals
      if (/^[ \t]*\d+\.\d{3,}/.test(m[0])) continue;
      const label = prio === 0
        ? `§ ${m[1]}`
        : prio === 3
          ? `Art. ${m[1]}`
          : `§ ${m[1]}`;
      hits.push({ start: m.index, lineEnd: m.index + m[0].length, label, prio });
    }
  });

  hits.sort((a, b) => a.start - b.start || a.prio - b.prio);
  const unique: typeof hits = [];
  for (const h of hits) {
    const prev = unique[unique.length - 1];
    if (prev && h.start < prev.lineEnd + 1) continue;
    // Avoid duplicate header on consecutive lines with same number
    if (prev && prev.label === h.label && h.start - prev.start < 140) continue;
    unique.push(h);
  }
  return unique;
}

function splitRangeIntoSpans(
  text: string,
  baseOffset: number,
  section: string,
  maxLen = 760,
): Span[] {
  const trimmedStart = text.length - text.trimStart().length;
  const body = text.slice(trimmedStart).trimEnd();
  const bodyOffset = baseOffset + trimmedStart;
  if (!body) return [];
  if (body.length <= maxLen) {
    return [{ start: bodyOffset, end: bodyOffset + body.length, section }];
  }

  // Break on blank lines, bullets, or sentence ends without breaking verbatim offsets.
  const breakRe = /\n\s*\n|(?:^|\n)\s*(?:•|\(|[-–])\s|[.!?]\s+/g;
  const breaks: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = breakRe.exec(body)) !== null) {
    const pos = m.index + m[0].length;
    if (pos > 0 && pos < body.length) breaks.push(pos);
  }

  const spans: Span[] = [];
  let cursor = 0;
  let part = 0;
  while (cursor < body.length) {
    let end = Math.min(body.length, cursor + maxLen);
    if (end < body.length) {
      const candidates = breaks.filter((b) => b > cursor + Math.floor(maxLen * 0.35) && b <= end);
      if (candidates.length > 0) end = candidates[candidates.length - 1];
    }
    const slice = body.slice(cursor, end).trim();
    if (slice.length > 15) {
      const s = bodyOffset + cursor + (body.slice(cursor, end).length - body.slice(cursor, end).trimStart().length);
      spans.push({
        start: s,
        end: s + slice.length,
        section: part === 0 ? section : `${section} (cont.)`,
      });
      part += 1;
    }
    cursor = Math.max(end, cursor + 1);
  }
  return spans;
}

/** Chunks page text using exact offsets into page strings — guarantees verbatim quotes. */
export function chunkPages(pages: string[]): Chunk[] {
  const chunks: Chunk[] = [];
  let idx = 0;

  pages.forEach((pageText, i) => {
    if (!pageText || !pageText.trim()) return;
    const pageNum = i + 1;
    const headers = findHeaderSpans(pageText);

    if (headers.length >= 2) {
      for (let h = 0; h < headers.length; h += 1) {
        const cur = headers[h];
        const nextStart = h + 1 < headers.length ? headers[h + 1].start : pageText.length;
        const bodyStart = cur.start;
        const slice = pageText.slice(bodyStart, nextStart);
        // Strip the header title line from quote body only if body exists separately
        const bodyTextStart = slice.indexOf("\n");
        const contentBase =
          bodyTextStart >= 0 && nextStart - cur.lineEnd > 30
            ? bodyStart + bodyTextStart + 1
            : bodyStart;
        const content = pageText.slice(contentBase, nextStart);
        if (content.trim().length > 20) {
          const spans = splitRangeIntoSpans(content, contentBase, cur.label, 760);
          for (const s of spans) {
            chunks.push({
              text: pageText.slice(s.start, s.end),
              page: pageNum,
              section: s.section,
              index: idx++,
            });
          }
        } else {
          chunks.push({
            text: slice.trim(),
            page: pageNum,
            section: cur.label,
            index: idx++,
          });
        }
      }
      return;
    }

    // Unnumbered text: keep blank-line paragraphs separate so distinct traps stay distinct
    const paraRe = /[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g;
    const paras: { s: number; e: number }[] = [];
    let pm: RegExpExecArray | null;
    while ((pm = paraRe.exec(pageText)) !== null) {
      if (pm[0].trim().length > 0) paras.push({ s: pm.index, e: pm.index + pm[0].length });
    }

    const groups: { s: number; e: number }[] = [];
    for (let i = 0; i < paras.length; i++) {
      const cur = paras[i];
      const curLen = cur.e - cur.s;
      // Merge short heading-like lines (< 90 chars, no sentence end) with the next paragraph
      const isHeadingLike = curLen < 90 && !/[.!?]$/.test(pageText.slice(cur.s, cur.e).trim());
      if (isHeadingLike && i + 1 < paras.length) {
        const nxt = paras[i + 1];
        if (nxt.e - cur.s < 680) {
          groups.push({ s: cur.s, e: nxt.e });
          i++;
          continue;
        }
      }
      groups.push(cur);
    }

    groups.forEach((g, gi) => {
      const spans = splitRangeIntoSpans(pageText.slice(g.s, g.e), g.s, `¶ ${gi + 1}`, 460);
      for (const sp of spans) {
        chunks.push({ text: pageText.slice(sp.start, sp.end), page: pageNum, section: sp.section, index: idx++ });
      }
    });
  });

  return chunks.filter((c) => c.text.trim().length >= 25);
}
