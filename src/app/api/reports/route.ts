import { randomBytes } from "crypto";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditReports } from "@/db/schema";
import { maskPII, maskProsePII, maskTitlePII } from "@/lib/pii";
import { computeRiskScore } from "@/lib/scoring";
import { CATEGORIES, DOC_TYPE_LABELS, pointsFor, riskLabelFor } from "@/lib/categories";
import { buildCategoryBreakdown } from "@/lib/scoring";
import type { AuditReport, DocType } from "@/lib/types";

export const dynamic = "force-dynamic";

function sanitizeReportForStorage(raw: AuditReport): AuditReport {
  const docType: DocType =
    raw.docType === "lease" || raw.docType === "offer" || raw.docType === "freelance" || raw.docType === "terms"
      ? raw.docType
      : "terms";

  // Re-mask everything through PII engine (idempotent on existing tokens) and \f page separator
  const pagesJoined = (raw.pages ?? []).slice(0, 60).map((p) => String(p).slice(0, 6000)).join("\n\f\n");
  const maskedPagesText = maskPII(pagesJoined).text;
  const pages = maskedPagesText.split("\n\f\n");

  // Rebuild quotes from sanitized pages where possible, otherwise mask standalone quote
  const clauses = (raw.clauses ?? []).slice(0, 32).map((c, idx) => {
    const qMasked = maskPII(String(c.exact_quote || "")).text.trim();
    const ceMasked = maskPII(String(c.suggested_counter_edit || "")).text;
    const peMasked = maskProsePII(String(c.plain_english || ""));
    const whyMasked = maskProsePII(String(c.why_it_matters || ""));
    const cat = Object.prototype.hasOwnProperty.call(CATEGORIES, c.category) ? c.category : "unilateral";
    const sev = c.severity === "high" || c.severity === "medium" || c.severity === "low" ? c.severity : "medium";
    return {
      id: `c${idx + 1}`,
      category: cat,
      category_label: CATEGORIES[cat].label,
      severity: sev,
      exact_quote: qMasked,
      plain_english: peMasked,
      suggested_counter_edit: ceMasked,
      page: Math.min(pages.length, Math.max(1, Number(c.page) || 1)),
      section: String(c.section || `§ ${idx + 1}`).slice(0, 40),
      points: pointsFor(cat, sev),
      why_it_matters: whyMasked,
    };
  });

  const riskScore = computeRiskScore(clauses);
  const cleanTitle = maskTitlePII(String(raw.title || "Shared Contract Audit")).slice(0, 120);
  const cleanFile = maskTitlePII(String(raw.fileName || "contract.txt")).slice(0, 140);

  // PII counts across everything stored
  const piiCounts = maskPII([pagesJoined, ...clauses.flatMap((c) => [c.exact_quote, c.suggested_counter_edit])].join("\n")).pii;

  return {
    title: cleanTitle,
    docType,
    docTypeLabel: DOC_TYPE_LABELS[docType],
    fileName: cleanFile,
    riskScore,
    riskLabel: riskLabelFor(riskScore).label,
    summary: maskPII(String(raw.summary || "")).text.slice(0, 600),
    pageCount: pages.length,
    wordCount: pages.join(" ").trim().split(/\s+/).filter(Boolean).length,
    pages,
    clauses,
    counts: {
      high: clauses.filter((c) => c.severity === "high").length,
      medium: clauses.filter((c) => c.severity === "medium").length,
      low: clauses.filter((c) => c.severity === "low").length,
    },
    pii: {
      total: Math.max(raw.pii?.total ?? 0, piiCounts.total),
      emails: Math.max(raw.pii?.emails ?? 0, piiCounts.emails),
      phones: Math.max(raw.pii?.phones ?? 0, piiCounts.phones),
      names: Math.max(raw.pii?.names ?? 0, piiCounts.names),
      addresses: Math.max(raw.pii?.addresses ?? 0, piiCounts.addresses),
      ids: Math.max(raw.pii?.ids ?? 0, piiCounts.ids),
    },
    categoryBreakdown: buildCategoryBreakdown(clauses),
    engine: raw.usedLLM ? "Shared · Structured LLM + TS weights" : "Shared · ClauseLens Rules Engine",
    usedLLM: Boolean(raw.usedLLM),
    isSample: false,
    createdAt: new Date().toISOString(),
  };
}

export async function GET() {
  try {
    const rows = await db
      .select({
        slug: auditReports.slug,
        title: auditReports.title,
        docType: auditReports.docType,
        riskScore: auditReports.riskScore,
        counts: auditReports.counts,
        piiMaskedTotal: auditReports.piiMaskedTotal,
        createdAt: auditReports.createdAt,
      })
      .from(auditReports)
      .orderBy(desc(auditReports.createdAt))
      .limit(16);
    return Response.json({ ok: true, reports: rows });
  } catch {
    return Response.json({ ok: true, reports: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { report?: AuditReport };
    if (!body.report || !Array.isArray(body.report.clauses)) {
      return Response.json({ error: "Missing audit report payload." }, { status: 400 });
    }
    const clean = sanitizeReportForStorage(body.report);
    const slug = `cl-${randomBytes(5).toString("hex")}`;

    await db.insert(auditReports).values({
      slug,
      title: clean.title,
      docType: clean.docType,
      fileName: clean.fileName,
      riskScore: clean.riskScore,
      summary: clean.summary,
      counts: clean.counts,
      piiMaskedTotal: clean.pii.total,
      engine: clean.engine,
      reportData: clean,
    });

    return Response.json({ ok: true, slug, path: `/report/${slug}` });
  } catch (err) {
    console.error("Share report error:", err);
    return Response.json(
      { error: "Could not save shared report right now. You can still export or print it from this device." },
      { status: 500 },
    );
  }
}
