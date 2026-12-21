"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Type,
  UploadCloud,
  XCircle,
} from "lucide-react";
import type { AuditReport, DocType } from "@/lib/types";
import { extractFileInBrowser, maskPagesOnClient } from "@/lib/client-extract";
import DemoCinema from "./DemoCinema";

const STORAGE_KEY = "clauselens:latestAudit";

type IntakeMode = "file" | "paste";

export function persistAndOpenReport(report: AuditReport) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(report));
  } catch {
    // Session storage full — URL demo fallback still works
  }
}

export function readPersistedReport(): AuditReport | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuditReport;
    if (parsed && Array.isArray(parsed.pages) && Array.isArray(parsed.clauses)) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function DocumentIntake({
  compact = false,
  onReport,
  showSamples = true,
}: {
  compact?: boolean;
  onReport?: (report: AuditReport) => void;
  showSamples?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<IntakeMode>("file");
  const [docType, setDocType] = useState<DocType | "auto">("auto");
  const [pasted, setPasted] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [stageNum, setStageNum] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cinemaKind, setCinemaKind] = useState<"lease" | "offer" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function finishWithReport(report: AuditReport) {
    if (onReport) {
      onReport(report);
    } else {
      persistAndOpenReport(report);
      router.push("/audit?loaded=1");
    }
  }

  async function processFile(file: File) {
    setError(null);
    setBusy(true);
    setStageNum(1);
    setStatusMsg(`Opening ${file.name} in this browser tab…`);
    const started = Date.now();
    try {
      const extracted = await extractFileInBrowser(file, (msg) => setStatusMsg(msg));
      setStageNum(2);
      setStatusMsg("Masking names, emails, phone numbers & street addresses…");
      await new Promise((r) => setTimeout(r, 220));
      const { pages } = maskPagesOnClient(extracted.pages);

      setStageNum(3);
      setStatusMsg("Splitting clauses and computing deterministic Risk Score…");
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, docType, fileName: file.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Audit failed. Please try pasting the text.");

      const elapsed = Date.now() - started;
      if (elapsed < 900) await new Promise((r) => setTimeout(r, 900 - elapsed));
      setStatusMsg("Done — opening your side-by-side audit.");
      finishWithReport(data as AuditReport);
      setBusy(false);
    } catch (err) {
      setBusy(false);
      setStageNum(0);
      setError(err instanceof Error ? err.message : "Could not read that file.");
    }
  }

  async function processPaste() {
    if (pasted.trim().length < 80) {
      setError("Paste at least 80 characters (a couple of clauses) so the audit has something real to read.");
      return;
    }
    setError(null);
    setBusy(true);
    const started = Date.now();
    try {
      setStageNum(2);
      setStatusMsg("Masking personal identifiers inside your pasted text…");
      const { pages } = maskPagesOnClient([pasted]);
      setStageNum(3);
      setStatusMsg("Scoring flagged clauses and writing counter-edits…");
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pages,
          docType,
          fileName: `Pasted_${docType === "auto" ? "Contract" : docType}.txt`,
          title: docType === "lease" ? "Pasted Lease Clauses" : docType === "offer" ? "Pasted Offer Letter" : "Pasted Contract Text",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Audit failed.");
      const elapsed = Date.now() - started;
      if (elapsed < 850) await new Promise((r) => setTimeout(r, 850 - elapsed));
      finishWithReport(data as AuditReport);
      setBusy(false);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not audit pasted text.");
    }
  }

  async function loadSample(kind: "lease" | "offer" | "meridian") {
    setError(null);
    setBusy(true);
    setStageNum(3);
    setStatusMsg("Loading structured demo audit…");
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: kind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not load demo.");
      finishWithReport(data as AuditReport);
      setBusy(false);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Demo load failed.");
    }
  }

  return (
    <div>
      {/* Tabs + doc type */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/20 pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode("file")}
            disabled={busy}
            className={`flex items-center gap-2 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              mode === "file" ? "bg-ink text-paper-bright" : "text-ink/70 hover:bg-paper-deep"
            }`}
          >
            <FileUp className="h-3.5 w-3.5" /> PDF / DOCX
          </button>
          <button
            type="button"
            onClick={() => setMode("paste")}
            disabled={busy}
            className={`flex items-center gap-2 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              mode === "paste" ? "bg-ink text-paper-bright" : "text-ink/70 hover:bg-paper-deep"
            }`}
          >
            <Type className="h-3.5 w-3.5" /> Paste text
          </button>
        </div>

        <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
          <span>Type:</span>
          <select
            value={docType}
            disabled={busy}
            onChange={(e) => setDocType(e.target.value as DocType | "auto")}
            className="border border-ink/30 bg-paper-bright px-2 py-1.5 font-mono text-[11px] text-ink outline-none focus:border-ink"
          >
            <option value="auto">Auto-detect</option>
            <option value="lease">Rental lease</option>
            <option value="offer">Job / internship</option>
            <option value="freelance">Freelance</option>
            <option value="terms">Software terms</option>
          </select>
        </label>
      </div>

      {/* Body */}
      {busy ? (
        <div className={`${compact ? "py-7" : "py-9"} px-3`}>
          <div className="mx-auto max-w-md text-center">
            <Loader2 className="mx-auto h-9 w-9 animate-spin text-coral" />
            <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-wider text-ink">{statusMsg}</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-left font-mono text-[10px]">
              {[
                "1. Parse locally",
                "2. Mask PII",
                "3. Score + redline",
              ].map((label, idx) => (
                <div
                  key={label}
                  className={`border px-2 py-2 ${
                    stageNum >= idx + 1 ? "border-ink bg-mint-wash text-ink font-semibold" : "border-ink/15 text-ink-muted"
                  }`}
                >
                  {stageNum > idx + 1 ? "✓ " : ""}
                  {label}
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" /> Raw PDF/DOCX never leaves this tab.
            </p>
          </div>
        </div>
      ) : mode === "file" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void processFile(f);
          }}
          className={`mt-3 flex flex-col items-center justify-center border-2 border-dashed px-4 text-center transition-colors ${
            compact ? "py-7" : "py-9"
          } ${dragging ? "border-ink bg-mint-wash" : "border-ink/35 bg-paper"}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void processFile(f);
              e.currentTarget.value = "";
            }}
          />
          <div className="flex h-12 w-12 items-center justify-center border border-ink bg-paper-bright shadow-[3px_3px_0_#121D1F]">
            <UploadCloud className="h-6 w-6 text-ink" />
          </div>
          <p className={`${compact ? "mt-3 text-base" : "mt-4 text-xl"} font-semibold tracking-[-0.02em] text-ink`}>
            Drop your contract here
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
            PDF (via PDF.js) or Word .docx (via Mammoth) — unpacked in JavaScript right here, with PII masked before analysis.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-lift flex items-center gap-2 border border-ink bg-ink px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper-bright"
            >
              Choose a file <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] uppercase text-ink-muted">.pdf · .docx · .txt</span>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={compact ? 5 : 6}
            placeholder={'Paste the "sketchy" part of your lease or offer here — e.g.\n\n7. Early Termination. Tenant shall pay three (3) months\' rent as liquidated damages…'}
            className="w-full resize-y border border-ink/35 bg-paper-bright p-3 font-mono text-xs leading-relaxed text-ink outline-none focus:border-ink focus:ring-2 focus:ring-mint"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-ink-muted">{pasted.length.toLocaleString()} chars · PII masked before sending</span>
            <button
              type="button"
              onClick={() => void processPaste()}
              className="btn-lift flex items-center gap-2 border border-ink bg-ink px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-paper-bright"
            >
              Audit this text <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-start gap-2 border border-coral-deep bg-coral-wash p-3 text-xs text-[#7A2412]">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Couldn&apos;t run that file</p>
            <p className="mt-0.5 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Sample demos */}
      {showSamples && (
        <div className="mt-4 border-t border-ink/20 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-ink-muted">
              <Sparkles className="h-3 w-3" /> 1-click demo library
            </span>
            <span className="font-mono text-[10px] text-ink-muted">No signup</span>
          </div>

          <div className={`grid gap-2.5 ${compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-2"}`}>
            <div className="flex items-center justify-between gap-2 border border-ink/25 bg-paper-bright p-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void loadSample("lease")}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink bg-coral font-mono text-xs font-bold text-ink">
                  68
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink group-hover:underline">Tricky Rental Lease</span>
                  <span className="block font-mono text-[10px] text-ink-muted">5 pages · 11 flags</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCinemaKind("lease")}
                className="flex shrink-0 items-center gap-1 border border-ink bg-paper px-2 py-1.5 font-mono text-[10px] font-semibold uppercase text-ink hover:bg-coral"
                title="Play cinematic demo upload"
              >
                <Play className="h-3 w-3 fill-current" /> Demo
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 border border-ink/25 bg-paper-bright p-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void loadSample("offer")}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink bg-coral font-mono text-xs font-bold text-ink">
                  93
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink group-hover:underline">Internship Offer</span>
                  <span className="block font-mono text-[10px] text-ink-muted">5 pages · 11 flags</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCinemaKind("offer")}
                className="flex shrink-0 items-center gap-1 border border-ink bg-paper px-2 py-1.5 font-mono text-[10px] font-semibold uppercase text-ink hover:bg-coral"
                title="Play cinematic demo upload"
              >
                <Play className="h-3 w-3 fill-current" /> Demo
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <button
              type="button"
              disabled={busy}
              onClick={() => void loadSample("meridian")}
              className="flex items-center gap-1 underline underline-offset-4 hover:text-ink"
            >
              <CheckCircle2 className="h-3 w-3 text-emerald-700" /> Or try Meridian&apos;s clean offer (Score 14)
            </button>
            <button
              type="button"
              onClick={() => router.push("/compare")}
              className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink hover:underline"
            >
              Compare two offers <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {cinemaKind && <DemoCinema kind={cinemaKind} onClose={() => setCinemaKind(null)} />}
    </div>
  );
}

export { FileText as DocIcon };
