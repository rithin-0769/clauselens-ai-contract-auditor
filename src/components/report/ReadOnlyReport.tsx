"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileSearch,
  Lock,
  Printer,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/brand";
import RiskGauge from "@/components/audit/RiskGauge";
import { SEVERITY_COLORS } from "@/lib/categories";
import { getPageSpans } from "@/lib/highlights";
import { computeWordDiff } from "@/lib/diff";
import type { AuditReport, Severity } from "@/lib/types";

export default function ReadOnlyReport({
  report,
  slug,
  dateLabel,
  readOnlyLabel = "Read-only snapshot",
}: {
  report: AuditReport;
  slug: string;
  dateLabel: string;
  readOnlyLabel?: string;
}) {
  const [layout, setLayout] = useState<"both" | "list">("both");
  const [sevFilter, setSevFilter] = useState<"all" | Severity>("all");
  const [activeId, setActiveId] = useState<string | null>(report.clauses[0]?.id ?? null);
  const [diffOpen, setDiffOpen] = useState<string[]>([]);

  const visibleClauses = useMemo(
    () => report.clauses.filter((c) => sevFilter === "all" || c.severity === sevFilter),
    [report, sevFilter],
  );

  const clausesByPage = useMemo(() => {
    const m = new Map<number, typeof report.clauses>();
    for (const c of report.clauses) {
      const arr = m.get(c.page) ?? [];
      arr.push(c);
      m.set(c.page, arr);
    }
    return m;
  }, [report]);

  const pageSpans = useMemo(
    () => report.pages.map((t, idx) => getPageSpans(t, clausesByPage.get(idx + 1) ?? [])),
    [report.pages, clausesByPage],
  );

  function scrollToFinding(id: string) {
    setActiveId(id);
    const el = document.getElementById(`finding-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function scrollToPageMark(id: string) {
    const el = document.getElementById(`ro-mark-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className="min-h-screen bg-paper paper-texture text-ink">
      <div className="no-print">
        <SiteHeader variant="ink" />
      </div>

      {/* Read-only banner */}
      <div className="border-b-2 border-ink bg-mint text-ink">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> {readOnlyLabel}
            </span>
            <span className="hidden text-ink/40 sm:inline">|</span>
            <span className="hidden text-[11px] font-normal sm:inline">PII masked before analysis · Original PDF never stored</span>
          </div>
          <div className="no-print flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 border border-ink bg-paper-bright px-3 py-1.5 font-mono text-[11px] font-semibold uppercase hover:bg-ink hover:text-paper-bright"
            >
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
            <Link
              href="/audit"
              className="border border-ink bg-ink px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-paper-bright hover:bg-coral hover:text-ink hover:border-coral"
            >
              Run your own audit
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        {/* Report header */}
        <div className="print-clean border-2 border-ink bg-paper-bright p-5 shadow-[6px_6px_0_#121D1F] sm:p-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-coral-deep">
                ClauseLens Audit Report · {dateLabel} · Ref {slug}
              </div>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">{report.title}</h1>
              <p className="mt-1 font-mono text-xs text-ink-muted">
                {report.docTypeLabel} · Source file label: {report.fileName} · {report.pageCount} pages
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink/85">{report.summary}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    ["all", "All", report.clauses.length, "#121D1F"],
                    ["high", "High", report.counts.high, SEVERITY_COLORS.high],
                    ["medium", "Medium", report.counts.medium, SEVERITY_COLORS.medium],
                    ["low", "Low", report.counts.low, SEVERITY_COLORS.low],
                  ] as const
                ).map(([val, label, count, color]) => (
                  <button
                    key={val}
                    onClick={() => setSevFilter(val)}
                    className={`no-print flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] ${
                      sevFilter === val ? "border-ink bg-ink text-paper-bright" : "border-ink/25 bg-paper text-ink"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                    {label} ({count})
                  </button>
                ))}
                <span className="hidden print:inline font-mono text-xs">Severity filter: {sevFilter}</span>
              </div>
            </div>

            <div className="w-full max-w-[220px] shrink-0 border-t border-ink/20 pt-4 lg:border-l lg:border-t-0 lg:border-ink/20 lg:pl-8 lg:pt-0">
              <RiskGauge score={report.riskScore} />
              <p className="mt-3 text-center font-mono text-[9.5px] leading-relaxed text-ink-muted">{report.engine}</p>
            </div>
          </div>
        </div>

        {/* Layout switch */}
        <div className="no-print mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex border border-ink bg-paper-bright font-mono text-xs">
            <button
              onClick={() => setLayout("both")}
              className={`px-3.5 py-2 ${layout === "both" ? "bg-ink text-paper-bright" : "text-ink"}`}
            >
              Document + Findings
            </button>
            <button
              onClick={() => setLayout("list")}
              className={`px-3.5 py-2 ${layout === "list" ? "bg-ink text-paper-bright" : "text-ink"}`}
            >
              Findings list ({visibleClauses.length})
            </button>
          </div>
          <p className="font-mono text-[11px] text-ink-muted">
            Read-only: you can filter and jump between quotes, not edit them.
          </p>
        </div>

        <div className={`mt-4 grid grid-cols-1 gap-6 ${layout === "both" ? "lg:grid-cols-[1fr_1.06fr]" : ""}`}>
          {/* Document column */}
          {layout === "both" && (
            <div className="pane-scroll min-h-[420px] lg:sticky lg:top-4 lg:max-h-[calc(100vh-32px)] lg:overflow-y-auto print:static print:max-h-none print:overflow-visible print:mt-6 print:w-full">
              {report.pages.map((pageText, pIdx) => {
                const spans = pageSpans[pIdx] ?? [];
                const nodes: React.ReactNode[] = [];
                let cursor = 0;
                spans.forEach((span, sIdx) => {
                  if (span.start > cursor) nodes.push(<span key={`t-${sIdx}`}>{pageText.slice(cursor, span.start)}</span>);
                  const c = span.clause;
                  nodes.push(
                    <mark
                      key={`m-${c.id}-${sIdx}`}
                      id={`ro-mark-${c.id}`}
                      onClick={() => scrollToFinding(c.id)}
                      className={`doc-hl ${c.severity === "high" ? "hl-high" : c.severity === "medium" ? "hl-medium" : "hl-low"} ${
                        activeId === c.id ? "hl-selected" : ""
                      } ${sevFilter !== "all" && sevFilter !== c.severity ? "hl-dim" : ""}`}
                      title={`Click to read finding: ${c.category_label}`}
                    >
                      {pageText.slice(span.start, span.end)}
                    </mark>,
                  );
                  cursor = span.end;
                });
                if (cursor < pageText.length) nodes.push(<span key="tail">{pageText.slice(cursor)}</span>);

                return (
                  <article
                    key={pIdx}
                    className="print-clean mx-auto mb-5 max-w-[720px] border border-ink/20 bg-paper-bright p-6 shadow-[0_3px_12px_rgba(18,29,31,0.1)] sm:p-8"
                  >
                    <div className="mb-4 flex items-center justify-between border-b border-ink/15 pb-2 font-mono text-[9px] uppercase tracking-widest text-ink-muted">
                      <span>{report.fileName}</span>
                      <span>Page {pIdx + 1} / {report.pageCount}</span>
                    </div>
                    <div className="contract-text whitespace-pre-wrap">{nodes}</div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Findings cards */}
          <div className="space-y-4 print:mt-6">
            {visibleClauses.map((c) => {
              const showDiff = diffOpen.includes(c.id);
              const diff = computeWordDiff(c.exact_quote.replace(/\s+/g, " "), c.suggested_counter_edit);
              return (
                <article
                  key={c.id}
                  id={`finding-${c.id}`}
                  className={`print-clean border-2 bg-paper-bright p-5 transition-shadow ${
                    activeId === c.id ? "border-ink shadow-[5px_5px_0_#121D1F]" : "border-ink/25"
                  }`}
                  onClick={() => setActiveId(c.id)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-ink bg-paper px-2 py-0.5 font-mono text-[11px] font-semibold">{c.section}</span>
                      <span className="font-bold text-ink">{c.category_label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink"
                        style={{ backgroundColor: SEVERITY_COLORS[c.severity] }}
                      >
                        {c.severity} · {c.points} pts
                      </span>
                      {layout === "both" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToPageMark(c.id);
                          }}
                          className="no-print flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-ink"
                        >
                          <FileSearch className="h-3 w-3" /> p.{c.page}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-[15px] font-semibold leading-snug text-ink">{c.plain_english}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    <strong className="font-mono text-[10px] uppercase text-ink">Consequence: </strong>
                    {c.why_it_matters}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
                      Counter-edit comparison
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDiffOpen((prev) =>
                          prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                        );
                      }}
                      className="no-print flex items-center gap-1 font-mono text-[10px] text-ink underline underline-offset-4 hover:text-coral-deep"
                    >
                      <Sparkles className="h-3 w-3" /> {showDiff ? "Show side-by-side" : "View redline diff"}
                    </button>
                  </div>

                  {showDiff ? (
                    <div className="mt-2 border border-ink/20 bg-paper p-3 text-xs leading-relaxed" style={{ fontFamily: "Georgia, serif" }}>
                      {diff.map((part, i) =>
                        part.type === "del" ? (
                          <del key={i} className="bg-coral/25 text-[#8F2B15]">{part.text}</del>
                        ) : part.type === "add" ? (
                          <ins key={i} className="bg-mint/45 text-[#0D3B22] no-underline" style={{ boxShadow: "inset 0 -1.5px 0 #47a66f" }}>
                            {part.text}
                          </ins>
                        ) : (
                          <span key={i} className="text-ink/80">{part.text}</span>
                        ),
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 print:grid-cols-2">
                      <div className="border border-ink/15 bg-paper p-3" style={{ borderLeft: `3px solid ${SEVERITY_COLORS[c.severity]}` }}>
                        <div className="font-mono text-[9.5px] font-semibold uppercase text-ink-muted">Exact quote</div>
                        <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink">{c.exact_quote}</p>
                      </div>
                      <div className="border border-emerald-800/25 bg-mint-wash p-3">
                        <div className="font-mono text-[9.5px] font-semibold uppercase text-emerald-950">Suggested counter-edit</div>
                        <p className="mt-1 text-xs leading-relaxed text-ink">{c.suggested_counter_edit}</p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            {visibleClauses.length === 0 && (
              <div className="border border-ink/20 bg-paper-bright p-8 text-center text-sm text-ink-muted">
                No findings at this severity. <button onClick={() => setSevFilter("all")} className="font-semibold text-ink underline">Show all</button>
              </div>
            )}
          </div>
        </div>

        <p className="mt-10 border-t border-ink/20 pt-4 font-mono text-[10px] leading-relaxed text-ink-muted">
          Shared read-only via ClauseLens. Personal names, emails, phone numbers, and street addresses appear only as tokens like [NAME_1] / [EMAIL_1]. This report is a comprehension &amp; negotiation aid, not legal advice.
        </p>
      </div>
    </div>
  );
}
