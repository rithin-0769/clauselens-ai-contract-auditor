"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Loader2, X } from "lucide-react";
import type { AuditReport } from "@/lib/types";
import DocumentIntake from "@/components/intake/DocumentIntake";
import { CLAUSE_JSON_SCHEMA, SYSTEM_AUDIT_PROMPT } from "@/lib/audit-prompt";
import { CATEGORY_LIST, pointsFor } from "@/lib/categories";

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0B1314]/75 p-3 sm:p-6 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className={`flex max-h-[92vh] w-full ${wide ? "max-w-[1060px]" : "max-w-[680px]"} flex-col overflow-hidden border-2 border-ink bg-paper-bright shadow-[8px_8px_0_#121D1F]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-ink bg-paper-deep px-5 py-3.5">
          <div>
            <h3 className="text-lg font-bold tracking-tight">{title}</h3>
            {subtitle && <p className="font-mono text-[11px] text-ink-muted">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="border border-ink bg-paper-bright p-1.5 hover:bg-coral" aria-label="Close modal">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function UploadModal({
  onReport,
  onClose,
}: {
  onReport: (r: AuditReport) => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title="Audit a new document" subtitle="PDF · DOCX · Paste text — parsed locally, PII-masked before analysis" onClose={onClose} wide>
      <div className="max-w-2xl mx-auto">
        <DocumentIntake compact onReport={onReport} />
      </div>
    </ModalShell>
  );
}

export function ShareModal({ report, onClose }: { report: AuditReport; onClose: () => void }) {
  const [status, setStatus] = useState<"saving" | "done" | "error">("saving");
  const [slug, setSlug] = useState<string>("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ report }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.path) throw new Error(data.error || "Share failed.");
        setSlug(data.slug);
        setStatus("done");
      })
      .catch((e: Error) => {
        setError(e.message);
        setStatus("error");
      });
  }, [report]);

  const fullUrl = typeof window !== "undefined" && slug ? `${window.location.origin}/report/${slug}` : "";

  return (
    <ModalShell title="Share a read-only audit report" subtitle="Public link · read-only · PII-masked · no account needed to view" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-4 border border-ink/25 bg-paper p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-ink bg-coral font-mono text-xl font-bold">
            {report.riskScore}
          </div>
          <div>
            <div className="font-semibold text-ink">{report.title}</div>
            <div className="font-mono text-[11px] text-ink-muted">
              {report.clauses.length} findings · {report.pii.total} PII placeholders masked
            </div>
          </div>
        </div>

        {status === "saving" && (
          <div className="flex items-center gap-3 border border-ink/20 p-4 font-mono text-xs">
            <Loader2 className="h-4 w-4 animate-spin" /> Saving redacted snapshot to PostgreSQL…
          </div>
        )}

        {status === "error" && (
          <div className="border border-coral-deep bg-coral-wash p-4 text-sm text-[#7A2412]">
            <p className="font-semibold">Couldn&apos;t create a public link</p>
            <p className="mt-1 text-xs">{error}</p>
            <p className="mt-2 text-xs">Your audit is still right here in this tab and can be printed with Ctrl/Cmd+P.</p>
          </div>
        )}

        {status === "done" && (
          <div>
            <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Your read-only URL</label>
            <div className="mt-1.5 flex items-stretch border-2 border-ink bg-paper">
              <input readOnly value={fullUrl} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-xs text-ink outline-none" onFocus={(e) => e.currentTarget.select()} />
              <button
                onClick={() => {
                  void navigator.clipboard.writeText(fullUrl).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  });
                }}
                className="flex items-center gap-1.5 bg-ink px-4 font-mono text-xs font-semibold text-paper-bright hover:bg-coral hover:text-ink"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link
                href={`/report/${slug}`}
                target="_blank"
                className="flex items-center gap-1.5 font-mono text-xs font-semibold text-ink underline underline-offset-4 hover:text-coral-deep"
              >
                Open read-only report <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}

        <div className="border-t border-ink/15 pt-3 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink">What gets stored:</p>
          <p className="mt-1">
            A redacted snapshot of the findings and the masked working text shown on this screen (with <code className="font-mono text-ink">[NAME_1]</code> tokens). Your original PDF/DOCX file is never uploaded or stored. Anyone who has the link can view it.
          </p>
        </div>
      </div>
    </ModalShell>
  );
}

export function SchemaModal({ report, onClose }: { report: AuditReport; onClose: () => void }) {
  const [tab, setTab] = useState<"schema" | "prompt" | "weights">("schema");
  const [copied, setCopied] = useState(false);

  const sampleClause = report.clauses[0];
  const sampleStrictJson = sampleClause
    ? {
        category: sampleClause.category,
        severity: sampleClause.severity,
        exact_quote: sampleClause.exact_quote.slice(0, 110) + (sampleClause.exact_quote.length > 110 ? "…" : ""),
        plain_english: sampleClause.plain_english,
        suggested_counter_edit: sampleClause.suggested_counter_edit.slice(0, 110) + (sampleClause.suggested_counter_edit.length > 110 ? "…" : ""),
      }
    : null;

  const copyText = (text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <ModalShell
      title="Structured JSON schema, prompt & weights"
      subtitle="The exact contract used by POST /api/audit"
      onClose={onClose}
      wide
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(
          [
            ["schema", "JSON schema"],
            ["prompt", "System prompt"],
            ["weights", "Scoring weights"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`border px-3 py-1.5 font-mono text-xs font-semibold uppercase ${
              tab === key ? "border-ink bg-ink text-paper-bright" : "border-ink/30 bg-paper text-ink hover:border-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "schema" && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink/85">
            The LLM (when an API key is configured) returns items matching the strict schema below. ClauseLens then verifies <code className="font-mono text-xs bg-paper px-1">exact_quote</code> exists character-for-character inside the source chunk, attaches page &amp; section metadata, and runs <code className="font-mono text-xs bg-paper px-1">computeRiskScore()</code> in TypeScript.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="border border-ink/25 bg-paper p-3">
              <div className="font-mono text-[10px] font-semibold uppercase text-coral-deep">Core fields per flagged clause</div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11.5px] leading-relaxed text-ink">{`{
  category: "${sampleClause?.category ?? "penalty_fees"}", // enum of 12 keys
  severity: "low" | "medium" | "high",
  exact_quote: "verbatim substring...",
  plain_english: "clear 1-2 sentence meaning",
  suggested_counter_edit: "drop-in clause"
}`}</pre>
            </div>
            <div className="border border-ink/25 bg-paper p-3">
              <div className="font-mono text-[10px] font-semibold uppercase text-coral-deep">Live sample from this report</div>
              <pre className="mt-2 max-h-[170px] overflow-auto font-mono text-[10.5px] leading-relaxed text-ink">{JSON.stringify(sampleStrictJson, null, 2)}</pre>
            </div>
          </div>

          <div className="border border-ink bg-ink p-4 text-paper">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase text-mint-bright">
              <span>Full strict JSON Schema (response_format)</span>
              <button onClick={() => copyText(JSON.stringify(CLAUSE_JSON_SCHEMA, null, 2))} className="flex items-center gap-1 text-paper hover:text-mint-bright">
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} Copy
              </button>
            </div>
            <pre className="mt-2 max-h-[230px] overflow-auto font-mono text-[11px] leading-relaxed text-paper/85">
              {JSON.stringify(CLAUSE_JSON_SCHEMA, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {tab === "prompt" && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] text-ink-muted">Injected as system role alongside chunked masked pages:</span>
            <button onClick={() => copyText(SYSTEM_AUDIT_PROMPT)} className="flex items-center gap-1.5 border border-ink bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold hover:bg-mint-wash">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy prompt"}
            </button>
          </div>
          <pre className="max-h-[52vh] overflow-auto whitespace-pre-wrap border border-ink bg-paper p-4 font-mono text-xs leading-relaxed text-ink">
            {SYSTEM_AUDIT_PROMPT}
          </pre>
        </div>
      )}

      {tab === "weights" && (
        <div>
          <p className="text-sm text-ink/85">
            Deterministic formula: <code className="font-mono bg-paper px-1.5 py-0.5 text-xs">score = min(100, Σ pointsFor(category, severity))</code>. Applying a counter-edit removes that clause&apos;s points in your negotiated projection (and turns its highlight mint).
          </p>
          <div className="mt-4 overflow-x-auto border border-ink">
            <table className="w-full text-left text-xs">
              <thead className="bg-paper-deep font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Category key</th>
                  <th className="p-2.5">Label</th>
                  <th className="p-2.5">Weight</th>
                  <th className="p-2.5">High</th>
                  <th className="p-2.5">Medium</th>
                  <th className="p-2.5">Low</th>
                </tr>
              </thead>
              <tbody>
                {CATEGORY_LIST.map((c) => (
                  <tr key={c.key} className="border-t border-ink/15 odd:bg-paper-bright even:bg-paper">
                    <td className="p-2.5 font-mono text-[11px]">{c.key}</td>
                    <td className="p-2.5 font-medium">{c.label}</td>
                    <td className="p-2.5 font-mono">{c.weight}</td>
                    <td className="p-2.5 font-mono text-coral-deep font-semibold">{pointsFor(c.key, "high")}</td>
                    <td className="p-2.5 font-mono">{pointsFor(c.key, "medium")}</td>
                    <td className="p-2.5 font-mono">{pointsFor(c.key, "low")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-mono text-[11px] text-ink-muted">Current document score: {report.riskScore}/100 ({report.engine}).</p>
        </div>
      )}
    </ModalShell>
  );
}
