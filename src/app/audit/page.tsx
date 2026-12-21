import type { Metadata } from "next";
import AuditStudio from "@/components/audit/AuditStudio";
import { buildSampleReport } from "@/lib/audit-pipeline";
import type { Severity } from "@/lib/types";

export const metadata: Metadata = {
  title: "Audit Studio — ClauseLens",
  description:
    "Side-by-side red flag audit with deterministic 0–100 Risk Score, PII-masked clauses, plain-English breakdowns and counter-edit redlines.",
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const demoParam = typeof sp.demo === "string" ? sp.demo : "lease";
  const kind = demoParam === "offer" ? "offer" : demoParam === "meridian" ? "meridian" : "lease";
  const initialReport = buildSampleReport(kind);

  const sevRaw = typeof sp.severity === "string" ? sp.severity : "all";
  const initialSeverity =
    sevRaw === "high" || sevRaw === "medium" || sevRaw === "low"
      ? (sevRaw as Severity)
      : "all";

  return (
    <AuditStudio
      initialReport={initialReport}
      initialSeverity={initialSeverity}
      initialCategory={typeof sp.category === "string" ? sp.category : undefined}
      initialClearedAll={sp.applyRedlines === "1"}
      loadPersisted={sp.loaded === "1"}
    />
  );
}
