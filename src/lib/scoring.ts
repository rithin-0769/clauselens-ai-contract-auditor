import { CATEGORY_LIST, pointsFor, riskLabelFor } from "./categories";
import type {
  AuditClause,
  CategoryBreakdownItem,
  CategoryKey,
  Severity,
} from "./types";

const SEVERITY_RANK: Record<Severity, number> = { high: 3, medium: 2, low: 1 };

/**
 * Deterministic Risk Score (0–100):
 * sum of fixed points per (category, severity) across uncleared clauses, capped at 100.
 * Same inputs always produce the exact same number — no LLM randomness in the score.
 */
export function computeRiskScore(
  clauses: AuditClause[],
  clearedIds?: Iterable<string>,
): number {
  const cleared = clearedIds ? new Set(clearedIds) : null;
  const total = clauses.reduce(
    (sum, c) => sum + (cleared?.has(c.id) ? 0 : pointsFor(c.category, c.severity)),
    0,
  );
  return Math.min(100, Math.max(0, total));
}

export function buildCategoryBreakdown(
  clauses: AuditClause[],
  clearedIds?: Iterable<string>,
): CategoryBreakdownItem[] {
  const cleared = clearedIds ? new Set(clearedIds) : null;
  const map = new Map<CategoryKey, CategoryBreakdownItem>();

  for (const c of clauses) {
    const pts = pointsFor(c.category, c.severity);
    const existing = map.get(c.category);
    const remaining = cleared?.has(c.id) ? 0 : pts;
    if (!existing) {
      map.set(c.category, {
        category: c.category,
        label: CATEGORY_LIST.find((x) => x.key === c.category)?.shortLabel ?? c.category,
        points: pts,
        remainingPoints: remaining,
        count: 1,
        topSeverity: c.severity,
      });
    } else {
      existing.points += pts;
      existing.remainingPoints += remaining;
      existing.count += 1;
      if (SEVERITY_RANK[c.severity] > SEVERITY_RANK[existing.topSeverity]) {
        existing.topSeverity = c.severity;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.points - a.points || b.count - a.count);
}

export function summarizeReport(clauses: AuditClause[], docTypeLabel: string): string {
  const highs = clauses.filter((c) => c.severity === "high").length;
  const mediums = clauses.filter((c) => c.severity === "medium").length;
  const score = computeRiskScore(clauses);
  if (clauses.length === 0) {
    return `No aggressive patterns matched in this ${docTypeLabel.toLowerCase()}. Still read payment and termination lines yourself before signing.`;
  }
  const topCategories = Array.from(
    new Set(
      [...clauses]
        .sort((a, b) => pointsFor(b.category, b.severity) - pointsFor(a.category, a.severity))
        .map((c) => c.category_label),
    ),
  )
    .slice(0, 3)
    .join(", ");
  return `We flagged ${clauses.length} clauses worth a second look (${highs} high, ${mediums} medium). The heaviest pressure points are ${topCategories}. Deterministic risk lands at ${score}/100.`;
}

export { riskLabelFor };
