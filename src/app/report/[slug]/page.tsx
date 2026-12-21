import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditReports } from "@/db/schema";
import ReadOnlyReport from "@/components/report/ReadOnlyReport";
import { buildSampleReport } from "@/lib/audit-pipeline";
import type { AuditReport } from "@/lib/types";

export const dynamic = "force-dynamic";

function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === "sample-lease" || slug === "sample-offer" || slug === "sample-meridian") {
    const report: AuditReport =
      slug === "sample-lease"
        ? buildSampleReport("lease")
        : slug === "sample-offer"
          ? buildSampleReport("offer")
          : buildSampleReport("meridian");
    return (
      <ReadOnlyReport
        report={report}
        slug={slug}
        dateLabel="Built-in sample"
        readOnlyLabel="Sample read-only report"
      />
    );
  }

  let row: typeof auditReports.$inferSelect | undefined;
  try {
    const rows = await db.select().from(auditReports).where(eq(auditReports.slug, slug)).limit(1);
    row = rows[0];
  } catch {
    notFound();
  }

  if (!row) notFound();
  const report = row.reportData as AuditReport;
  if (!report || !Array.isArray(report.pages) || !Array.isArray(report.clauses)) {
    notFound();
  }

  return (
    <ReadOnlyReport
      report={{ ...report, slug: row.slug }}
      slug={row.slug}
      dateLabel={fmtDate(row.createdAt)}
      readOnlyLabel="Shared read-only audit"
    />
  );
}
