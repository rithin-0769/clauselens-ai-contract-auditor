import { CATEGORIES, DOC_TYPE_LABELS, pointsFor, riskLabelFor } from "./categories";
import { chunkPages } from "./chunker";
import {
  LEASE_CURATED,
  LEASE_DEMO_SPEC,
  MERIDIAN_CURATED,
  MERIDIAN_DEMO_SPEC,
  OFFER_CURATED,
  OFFER_DEMO_SPEC,
} from "./demo-data";
import type { CuratedSpec } from "./demo-data";
import { maskPII, summarizeTokens } from "./pii";
import { analyzeWithRules, normalizeCategory } from "./rules-engine";
import { buildCategoryBreakdown, computeRiskScore, summarizeReport } from "./scoring";
import { CLAUSE_JSON_SCHEMA, SYSTEM_AUDIT_PROMPT, buildUserPromptForChunks } from "./audit-prompt";
import type { AuditClause, AuditReport, Chunk, DocType, Severity } from "./types";

export type SampleKind = "lease" | "offer" | "meridian";

export function isSampleKind(v: unknown): v is SampleKind {
  return v === "lease" || v === "offer" || v === "meridian";
}

function maskPagesConsistently(rawPages: string[]): {
  pages: string[];
  pii: AuditReport["pii"];
} {
  const cleanRaw = rawPages.map((p) => (p ?? "").replace(/\r\n/g, "\n")).filter((p) => p.trim().length > 0);
  const effective = cleanRaw.length ? cleanRaw : ["No readable text extracted from this document."];
  const joined = effective.join("\n\f\n");
  const masked = maskPII(joined);
  const split = masked.text.split("\n\f\n");
  const finalPages = split.length === effective.length ? split : effective.map((p) => maskPII(p).text);
  return { pages: finalPages, pii: summarizeTokens(finalPages.join("\n")) };
}

function countWords(pages: string[]): number {
  return pages.join(" ").trim().split(/\s+/).filter(Boolean).length;
}

function makeClause(
  partial: Omit<AuditClause, "points" | "category_label" | "id">,
  idx: number,
): AuditClause {
  return {
    ...partial,
    id: `c${idx + 1}`,
    category_label: CATEGORIES[partial.category].label,
    points: pointsFor(partial.category, partial.severity),
  };
}

function buildSummaryForSample(kind: SampleKind, score: number): string {
  if (kind === "lease") {
    return "Three heavy-hitters drive this score to 68: a $5,845 early-exit package ($5,550 rent penalty + $295 fee), $850 of your deposit quietly made non-refundable, and arbitration 120 miles away costing ~$1,400 per side just to file. Around them sit 60-day move-out and auto-renewal traps, 12-hour entry notice, and unilateral fee changes.";
  }
  if (kind === "offer") {
    return "This internship letter claims your side projects, bans you from most of tech for 12 months after a 12-week internship, claws back 100% of your $6,500 gross bonus if you don't convert to full-time, and asks you to indemnify them for ordinary bugs.";
  }
  return "This is what a healthy internship offer looks like: $42/hour with 1.5x overtime, an explicit side-project carve-out, and no non-compete. Only minor logistics notes stood out — nothing that should stop you from signing.";
}

export function buildSampleReport(kind: SampleKind): AuditReport {
  const def =
    kind === "lease"
      ? { ...LEASE_DEMO_SPEC, curated: LEASE_CURATED }
      : kind === "offer"
        ? { ...OFFER_DEMO_SPEC, curated: OFFER_CURATED }
        : { ...MERIDIAN_DEMO_SPEC, curated: MERIDIAN_CURATED };

  const curated: CuratedSpec[] = def.curated;
  const { pages, pii } = maskPagesConsistently(def.pages);
  const chunks = chunkPages(pages);

  const mapped: AuditClause[] = [];
  for (const spec of curated) {
    const secLabel = `§ ${spec.section}`;
    const chunk = chunks.find((ch) => ch.section === secLabel);
    if (!chunk) continue;
    const s = chunk.text.indexOf(spec.start);
    const e = s >= 0 ? chunk.text.indexOf(spec.end, s) : -1;
    const exact_quote =
      s >= 0 && e >= 0 ? chunk.text.slice(s, e + spec.end.length) : chunk.text.slice(0, 420);
    mapped.push(
      makeClause(
        {
          category: spec.category,
          severity: spec.severity,
          exact_quote,
          plain_english: spec.plain_english,
          suggested_counter_edit: spec.suggested_counter_edit,
          page: chunk.page,
          section: secLabel,
          why_it_matters: spec.why_it_matters,
        },
        mapped.length,
      ),
    );
  }

  mapped.sort((a, b) => a.page - b.page || a.section.localeCompare(b.section, undefined, { numeric: true }));
  mapped.forEach((c, i) => {
    c.id = `c${i + 1}`;
  });

  const riskScore = computeRiskScore(mapped);
  const docTypeLabel = DOC_TYPE_LABELS[def.docType];
  const counts = {
    high: mapped.filter((c) => c.severity === "high").length,
    medium: mapped.filter((c) => c.severity === "medium").length,
    low: mapped.filter((c) => c.severity === "low").length,
  };

  return {
    title: def.title,
    docType: def.docType,
    docTypeLabel,
    fileName: def.fileName,
    riskScore,
    riskLabel: riskLabelFor(riskScore).label,
    summary: buildSummaryForSample(kind, riskScore),
    pageCount: pages.length,
    wordCount: countWords(pages),
    pages,
    clauses: mapped,
    counts,
    pii,
    categoryBreakdown: buildCategoryBreakdown(mapped),
    engine: "ClauseLens Rules + Curated Demo",
    usedLLM: false,
    isSample: true,
  };
}

export function guessDocType(text: string): DocType {
  const lower = text.toLowerCase();
  const leaseHits = (lower.match(/landlord|tenant|premises|security deposit|rent\b|lease/g) || []).length;
  const offerHits = (lower.match(/salary|stipend|intern|position|benefits|hiring|full-time|compensation|employee|employer/g) || []).length;
  const freeHits = (lower.match(/freelance|independent contractor|deliverables|client|invoice|milestone/g) || []).length;
  if (leaseHits >= 4 && leaseHits >= offerHits) return "lease";
  if (offerHits >= 4 && offerHits >= freeHits) return "offer";
  if (freeHits >= 3) return "freelance";
  return leaseHits > 0 ? "lease" : offerHits > 0 ? "offer" : "terms";
}

export function splitTextToPages(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n");
  if (normalized.includes("\f")) {
    return normalized.split(/\f+/).filter((p) => p.trim().length > 0);
  }
  return normalized.trim() ? [normalized.trim()] : [];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Locates a verbatim slice in chunk text even if the LLM altered whitespace. */
function findVerbatimSlice(chunkText: string, rawQuote: string): string | null {
  const q = rawQuote.trim();
  if (!q) return null;
  const direct = chunkText.indexOf(q);
  if (direct >= 0) return chunkText.slice(direct, direct + q.length);

  const words = q.split(/\s+/).filter(Boolean);
  if (words.length < 3) return null;
  // Limit pattern length safely; find first 8 words and last 6 words to slice contiguous span
  if (words.length <= 30) {
    try {
      const pattern = new RegExp(words.map(escapeRegExp).join("\\s+"));
      const m = pattern.exec(chunkText);
      if (m) return m[0];
    } catch {
      return null;
    }
  } else {
    const head = words.slice(0, 8).map(escapeRegExp).join("\\s+");
    const tail = words.slice(-6).map(escapeRegExp).join("\\s+");
    try {
      const pattern = new RegExp(`${head}[\\s\\S]{0,1200}?${tail}`);
      const m = pattern.exec(chunkText);
      if (m) return m[0];
    } catch {
      return null;
    }
  }
  return null;
}

function dedupeOverlapping(clauses: AuditClause[]): AuditClause[] {
  const kept: AuditClause[] = [];
  const sevRank: Record<Severity, number> = { high: 3, medium: 2, low: 1 };
  const sorted = [...clauses].sort(
    (a, b) => sevRank[b.severity] - sevRank[a.severity] || b.points - a.points,
  );
  for (const c of sorted) {
    const overlap = kept.some((k) => {
      if (k.page !== c.page) return false;
      if (k.section !== c.section) return false;
      // Check shared substring chunk of 45 chars
      const probe = c.exact_quote.slice(0, 45);
      return k.exact_quote.includes(probe) || c.exact_quote.includes(k.exact_quote.slice(0, 45));
    });
    if (!overlap) kept.push(c);
  }
  return kept.sort((a, b) => a.page - b.page || a.section.localeCompare(b.section, undefined, { numeric: true }));
}

export interface AuditRunInput {
  demo?: SampleKind;
  docType?: DocType | "auto";
  pages?: string[];
  text?: string;
  fileName?: string;
  title?: string;
  disableLLM?: boolean;
}

interface RawLLMItem {
  chunk_index?: number;
  category?: string;
  severity?: string;
  exact_quote?: string;
  plain_english?: string;
  suggested_counter_edit?: string;
  why_it_matters?: string;
}

async function callOpenAI(batch: Chunk[], docTypeLabel: string): Promise<RawLLMItem[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: {
        type: "json_schema",
        json_schema: { name: "clause_audit", strict: true, schema: CLAUSE_JSON_SCHEMA },
      },
      messages: [
        { role: "system", content: SYSTEM_AUDIT_PROMPT },
        { role: "user", content: buildUserPromptForChunks(docTypeLabel, batch) },
      ],
    }),
    signal: AbortSignal.timeout(28000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;
  const parsed = JSON.parse(content) as { clauses?: RawLLMItem[] };
  return Array.isArray(parsed.clauses) ? parsed.clauses : null;
}

async function callAnthropic(batch: Chunk[], docTypeLabel: string): Promise<RawLLMItem[] | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  const model = process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 6000,
      temperature: 0,
      system: `${SYSTEM_AUDIT_PROMPT}\nRespond with raw JSON only matching this JSON Schema:\n${JSON.stringify(CLAUSE_JSON_SCHEMA)}`,
      messages: [{ role: "user", content: buildUserPromptForChunks(docTypeLabel, batch) }],
    }),
    signal: AbortSignal.timeout(28000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = (data.content ?? []).map((b) => b.text ?? "").join("\n").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(text) as { clauses?: RawLLMItem[] };
  return Array.isArray(parsed.clauses) ? parsed.clauses : null;
}

function hasLLMKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}

export async function runAuditPipeline(input: AuditRunInput): Promise<AuditReport> {
  if (input.demo && isSampleKind(input.demo)) {
    return buildSampleReport(input.demo);
  }

  let rawPages: string[] = [];
  if (input.pages && input.pages.length > 0) {
    rawPages = input.pages;
  } else if (input.text) {
    rawPages = splitTextToPages(input.text);
  }
  if (rawPages.length === 0) {
    throw new Error("No readable contract text found. Upload a text-based PDF/DOCX or paste the contract text.");
  }
  // Bound payload for safety: ~180k characters max (~60 pages)
  let budget = 180000;
  rawPages = rawPages
    .map((p) => {
      const slice = p.slice(0, Math.max(0, budget));
      budget -= slice.length;
      return slice;
    })
    .filter((p) => p.trim().length > 0);
  if (rawPages.length === 0) rawPages = ["Document exceeded length limit."];

  const { pages: maskedPages, pii: initialPii } = maskPagesConsistently(rawPages);
  const chunks = chunkPages(maskedPages);
  const docType: DocType =
    input.docType && input.docType !== "auto" ? input.docType : guessDocType(maskedPages.join("\n"));
  const docTypeLabel = DOC_TYPE_LABELS[docType];
  const fileName = input.fileName?.trim() || `Pasted ${docTypeLabel.toLowerCase()}.txt`;
  const title =
    input.title?.trim() ||
    fileName
      .replace(/\.(pdf|docx|txt|md)$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  const heuristicClauses = analyzeWithRules(chunks, docType);

  // Important: heuristic quotes were built from maskedPages — do NOT re-mask maskedPages with new numbering
  // that would shift [EMAIL_1] tokens. So assemble directly using maskedPages.
  const finalizeFromMasked = (
    clauses: AuditClause[],
    engine: string,
    usedLLM: boolean,
  ): AuditReport => {
    const riskScore = computeRiskScore(clauses);
    return {
      title,
      fileName,
      docType,
      docTypeLabel,
      riskScore,
      riskLabel: riskLabelFor(riskScore).label,
      summary: summarizeReport(clauses, docTypeLabel),
      pageCount: maskedPages.length,
      wordCount: countWords(maskedPages),
      pages: maskedPages,
      clauses,
      counts: {
        high: clauses.filter((c) => c.severity === "high").length,
        medium: clauses.filter((c) => c.severity === "medium").length,
        low: clauses.filter((c) => c.severity === "low").length,
      },
      pii: initialPii,
      categoryBreakdown: buildCategoryBreakdown(clauses),
      engine,
      usedLLM,
      createdAt: new Date().toISOString(),
    };
  };

  if (!input.disableLLM && hasLLMKey() && chunks.length > 0) {
    const batches: Chunk[][] = [];
    const maxChunks = Math.min(chunks.length, 48);
    for (let i = 0; i < maxChunks; i += 10) {
      batches.push(chunks.slice(i, Math.min(i + 10, maxChunks)));
    }

    const llmResults: AuditClause[] = [];
    let llmSucceededBatches = 0;

    for (const batch of batches) {
      try {
        const rawItems = process.env.OPENAI_API_KEY
          ? await callOpenAI(batch, docTypeLabel)
          : await callAnthropic(batch, docTypeLabel);
        if (!rawItems) continue;
        llmSucceededBatches += 1;
        for (const item of rawItems) {
          const chunk = batch.find((b) => b.index === item.chunk_index) ?? null;
          if (!chunk || typeof item.exact_quote !== "string") continue;
          const verbatim = findVerbatimSlice(chunk.text, item.exact_quote);
          if (!verbatim || verbatim.length < 20) continue;
          const severity: Severity =
            item.severity === "high" || item.severity === "medium" || item.severity === "low"
              ? item.severity
              : "medium";
          const category = normalizeCategory(item.category);
          llmResults.push({
            id: "",
            category,
            category_label: CATEGORIES[category].label,
            severity,
            exact_quote: verbatim,
            plain_english: (item.plain_english || "Review this clause carefully before signing.").trim(),
            suggested_counter_edit:
              (item.suggested_counter_edit || "Replace with balanced, mutual written terms agreed by both parties.").trim(),
            why_it_matters: (item.why_it_matters || "Can create unexpected cost or obligation.").trim(),
            page: chunk.page,
            section: chunk.section.replace(" (cont.)", ""),
            points: pointsFor(category, severity),
          });
        }
      } catch {
        // Timeout, network error, or invalid JSON — fall back below.
      }
    }

    if (llmSucceededBatches > 0 && llmResults.length > 0) {
      const cleaned = dedupeOverlapping(llmResults)
        .slice(0, 32)
        .map((c, i) => ({ ...c, id: `c${i + 1}` }));
      return finalizeFromMasked(cleaned, "Structured LLM (strict JSON) + TypeScript weights", true);
    }
  }

  // Deterministic rules engine — always works, zero API key needed
  const engineLabel = hasLLMKey() && !input.disableLLM
    ? "Deterministic Rules Engine (LLM fallback)"
    : "Deterministic Rules Engine";
  const cleanedHeuristic = heuristicClauses.map((c, i) => ({ ...c, id: `c${i + 1}` }));
  
  return finalizeFromMasked(cleanedHeuristic, engineLabel, false);
}
