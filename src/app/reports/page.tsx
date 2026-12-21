import Link from "next/link";
import { ArrowUpRight, FileText, Lock, Share2 } from "lucide-react";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditReports } from "@/db/schema";
import { SiteHeader } from "@/components/brand";
import { buildSampleReport } from "@/lib/audit-pipeline";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sample & Shared Reports — ClauseLens",
  description: "Browse ClauseLens sample read-only audits and recently shared redacted contract snapshots.",
};

interface SharedRow {
  slug: string;
  title: string;
  docType: string;
  riskScore: number;
  piiMaskedTotal: number;
  dateLabel: string;
}

export default async function ReportsPage() {
  const lease = buildSampleReport("lease");
  const offer = buildSampleReport("offer");
  const meridian = buildSampleReport("meridian");

  const samples = [
    {
      slug: "sample-lease",
      report: lease,
      tag: "Most popular · Rental lease",
      accent: "#F26B4F",
      desc: "The sample lease: non-refundable deposit slice, 3-month early exit penalty, 12-month auto-renewal, and arbitration 120 miles away.",
    },
    {
      slug: "sample-offer",
      report: offer,
      tag: "Internship offer · High risk",
      accent: "#E8A41C",
      desc: "Kestrel's internship offer: IP over side projects, 12-month non-compete for tech roles, 100% bonus clawback, and unpaid overtime.",
    },
    {
      slug: "sample-meridian",
      report: meridian,
      tag: "Healthy benchmark · Clean offer",
      accent: "#7ECFA0",
      desc: "What good looks like: $42/hr with 1.5x overtime, side-project IP carve-out, no non-compete, and only minor logistics notes.",
    },
  ];

  let shared: SharedRow[] = [];
  try {
    const rows = await db
      .select({
        slug: auditReports.slug,
        title: auditReports.title,
        docType: auditReports.docType,
        riskScore: auditReports.riskScore,
        piiMaskedTotal: auditReports.piiMaskedTotal,
        createdAt: auditReports.createdAt,
      })
      .from(auditReports)
      .orderBy(desc(auditReports.createdAt))
      .limit(12);

    shared = rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      docType: r.docType,
      riskScore: r.riskScore,
      piiMaskedTotal: r.piiMaskedTotal,
      dateLabel: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(r.createdAt),
    }));
  } catch {
    shared = [];
  }

  return (
    <div className="min-h-screen bg-paper paper-texture text-ink">
      <SiteHeader variant="ink" active="reports" />

      <section className="border-b border-ink/20 bg-paper">
        <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-coral-deep">
            Read-only report shelf · No account needed
          </p>
          <h1 className="mt-3 text-[clamp(2.3rem,5.5vw,4.2rem)] font-bold leading-none tracking-[-0.045em]">
            Proof you can <span className="font-serif font-normal italic text-coral-deep">pass along.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Every shared ClauseLens link opens a read-only page like these: exact quotes on the redacted document, plain-English explanations, and side-by-side counter-edits. Personal names and contact info never appear.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Built-in sample reports</h2>
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
          {samples.map((s) => (
            <Link
              key={s.slug}
              href={`/report/${s.slug}`}
              className="btn-lift group flex flex-col border-2 border-ink bg-paper-bright shadow-[5px_5px_0_#121D1F]"
            >
              <div className="flex items-center justify-between border-b-2 border-ink px-4 py-3" style={{ backgroundColor: s.accent }}>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">{s.tag}</span>
                <FileText className="h-4 w-4 text-ink" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold leading-snug tracking-tight group-hover:underline">{s.report.title}</h3>
                  <span className="shrink-0 border border-ink bg-paper px-2.5 py-1 font-mono text-lg font-bold">{s.report.riskScore}</span>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-muted">{s.desc}</p>
                <div className="mt-4 flex items-center justify-between border-t border-ink/15 pt-3 font-mono text-[10px] text-ink-muted">
                  <span>
                    {s.report.clauses.length} findings · {s.report.pii.total} PII masked
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-ink">
                    Read <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pb-20 sm:px-6">
        <div className="flex items-center justify-between border-t-2 border-ink pt-8">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Share2 className="h-5 w-5 text-coral-deep" /> Recently shared read-only audits
            </h2>
            <p className="mt-1 text-sm text-ink-muted">Pulled live from PostgreSQL — snapshots created via &ldquo;Share read-only report&rdquo; in the studio.</p>
          </div>
          <Link href="/audit" className="hidden border border-ink bg-ink px-3.5 py-2 font-mono text-xs font-semibold uppercase text-paper-bright sm:inline-block hover:bg-coral hover:text-ink">
            + Create one
          </Link>
        </div>

        {shared.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shared.map((row) => (
              <Link
                key={row.slug}
                href={`/report/${row.slug}`}
                className="flex items-center justify-between border border-ink/30 bg-paper-bright p-4 transition-colors hover:border-ink hover:bg-paper-deep"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{row.title}</div>
                  <div className="mt-1 font-mono text-[10px] uppercase text-ink-muted">
                    {row.docType} · {row.piiMaskedTotal} PII masked · {row.dateLabel}
                  </div>
                </div>
                <span className="ml-3 shrink-0 border border-ink bg-paper px-2.5 py-1 font-mono text-base font-bold">
                  {row.riskScore}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-4 border border-dashed border-ink/35 bg-paper-bright p-6 text-sm text-ink-muted">
            <Lock className="h-6 w-6 shrink-0 text-ink" />
            <div>
              <p className="font-semibold text-ink">No user-shared snapshots yet.</p>
              <p className="mt-0.5">
                Open <Link href="/audit" className="font-semibold text-coral-deep underline">the Audit Studio</Link>, click <strong>Share read-only report</strong>, and your redacted snapshot will appear right here.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
