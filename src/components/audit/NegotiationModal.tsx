"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, Mail, RotateCcw, X } from "lucide-react";
import { buildNegotiationEmail } from "@/lib/negotiation";
import type { EmailTone } from "@/lib/negotiation";
import type { AuditReport } from "@/lib/types";
import { SEVERITY_COLORS } from "@/lib/categories";

export default function NegotiationModal({
  report,
  clearedIds,
  onClose,
  benchmarkName,
  benchmarkAdvantage,
}: {
  report: AuditReport;
  clearedIds: string[];
  onClose: () => void;
  benchmarkName?: string;
  benchmarkAdvantage?: string;
}) {
  const [tone, setTone] = useState<EmailTone>("collaborative");
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const defaults = report.clauses.filter((c) => c.severity !== "low" || clearedIds.includes(c.id)).map((c) => c.id);
    return defaults.length ? defaults : report.clauses.map((c) => c.id);
  });
  const [useBenchmark, setUseBenchmark] = useState(Boolean(benchmarkName));
  const [copied, setCopied] = useState(false);
  const [manualBody, setManualBody] = useState<string | null>(null);
  const [manualSubject, setManualSubject] = useState<string | null>(null);

  const generated = useMemo(
    () =>
      buildNegotiationEmail({
        report,
        selectedIds,
        tone,
        benchmarkName: useBenchmark ? benchmarkName : undefined,
        benchmarkAdvantage: useBenchmark ? benchmarkAdvantage : undefined,
      }),
    [report, selectedIds, tone, useBenchmark, benchmarkName, benchmarkAdvantage],
  );

  const subject = manualSubject ?? generated.subject;
  const body = manualBody ?? generated.body;

  function toggle(id: string) {
    setManualBody(null);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function pickPreset(kind: "all" | "high" | "hm") {
    setManualBody(null);
    if (kind === "all") setSelectedIds(report.clauses.map((c) => c.id));
    else if (kind === "high") setSelectedIds(report.clauses.filter((c) => c.severity === "high").map((c) => c.id));
    else setSelectedIds(report.clauses.filter((c) => c.severity !== "low").map((c) => c.id));
  }

  async function copyEmail() {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadTxt() {
    const blob = new Blob([`Subject: ${subject}\n\n${body}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ClauseLens_Negotiation_${report.docType}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0B1314]/75 p-3 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="flex max-h-[93vh] w-full max-w-[1160px] flex-col overflow-hidden border-2 border-ink bg-paper-bright shadow-[10px_10px_0_#121D1F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-5 py-3.5 text-paper">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-mint-bright" />
            <div>
              <h3 className="font-semibold leading-tight">Negotiation email — citing exact clauses</h3>
              <p className="font-mono text-[10px] text-paper/60">{report.title} · Risk Score {report.riskScore}</p>
            </div>
          </div>
          <button onClick={onClose} className="border border-paper/25 p-1.5 text-paper hover:bg-coral hover:text-ink hover:border-coral" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[310px_1fr]">
          {/* Clause picker */}
          <div className="border-b-2 border-ink bg-paper p-4 lg:border-b-0 lg:border-r-2 lg:overflow-y-auto">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Include these clauses ({selectedIds.length})</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button onClick={() => pickPreset("all")} className="border border-ink/30 bg-paper-bright px-2 py-1 font-mono text-[10px] hover:bg-paper-deep">All</button>
              <button onClick={() => pickPreset("hm")} className="border border-ink/30 bg-paper-bright px-2 py-1 font-mono text-[10px] hover:bg-paper-deep">High + med</button>
              <button onClick={() => pickPreset("high")} className="border border-ink/30 bg-paper-bright px-2 py-1 font-mono text-[10px] hover:bg-paper-deep">High only</button>
            </div>

            <div className="mt-3 space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
              {report.clauses.map((c) => (
                <label key={c.id} className={`flex cursor-pointer items-start gap-2 border p-2 text-xs transition-colors ${selectedIds.includes(c.id) ? "border-ink bg-paper-bright" : "border-transparent opacity-60 hover:opacity-100"}`}>
                  <input type="checkbox" checked={selectedIds.includes(c.id)} onChange={() => toggle(c.id)} className="mt-0.5 accent-[#121D1F]" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[c.severity] }} />
                        {c.section}
                      </span>
                      <span className="text-ink-muted">p.{c.page}</span>
                    </span>
                    <span className="mt-0.5 block font-semibold text-ink">{c.category_label}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Email editor */}
          <div className="flex flex-col p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["collaborative", "Collaborative"],
                    ["firm", "Firm & concise"],
                    ["student", "Student voice"],
                  ] as [EmailTone, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => {
                      setTone(key);
                      setManualBody(null);
                    }}
                    className={`border px-3 py-1.5 font-mono text-[11px] ${
                      tone === key ? "border-ink bg-ink text-paper-bright" : "border-ink/30 bg-paper text-ink hover:border-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  setManualBody(null);
                  setManualSubject(null);
                }}
                className="flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> Reset edits
              </button>
            </div>

            {benchmarkName && (
              <label className="mt-3 flex items-center gap-2 border border-mint/50 bg-mint-wash px-3 py-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={useBenchmark}
                  onChange={(e) => {
                    setUseBenchmark(e.target.checked);
                    setManualBody(null);
                  }}
                  className="accent-[#121D1F]"
                />
                Mention competing offer benchmark ({benchmarkName}) as leverage
              </label>
            )}

            <label className="mt-3 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">Subject</label>
            <input
              value={subject}
              onChange={(e) => setManualSubject(e.target.value)}
              className="mt-1 w-full border border-ink/35 bg-white px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-ink"
            />

            <label className="mt-3 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              Email body · fully editable · quotes {selectedIds.length} flagged clause{selectedIds.length === 1 ? "" : "s"}
            </label>
            <textarea
              value={body}
              onChange={(e) => setManualBody(e.target.value)}
              rows={16}
              className="mt-1 w-full flex-1 resize-y border border-ink/35 bg-white p-4 font-mono text-[12px] leading-relaxed text-ink outline-none focus:border-ink"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10px] text-ink-muted">
                Tip: Replace [Landlord Name] / [Hiring Manager] and [Your Name] before sending.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={downloadTxt}
                  className="flex items-center gap-2 border border-ink bg-paper px-3 py-2.5 font-mono text-xs font-semibold uppercase hover:bg-paper-deep"
                >
                  <Download className="h-3.5 w-3.5" /> .txt
                </button>
                <a
                  href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
                  className="flex items-center gap-2 border border-ink bg-paper px-3 py-2.5 font-mono text-xs font-semibold uppercase hover:bg-paper-deep"
                >
                  Mail app
                </a>
                <button
                  onClick={() => void copyEmail()}
                  className="btn-lift flex items-center gap-2 border border-ink bg-coral px-4 py-2.5 font-mono text-xs font-semibold uppercase text-ink"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied to clipboard" : "Copy email"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
