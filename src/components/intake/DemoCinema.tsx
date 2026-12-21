"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FileText, Lock, RotateCcw, X } from "lucide-react";
import type { AuditReport } from "@/lib/types";
import { SEVERITY_COLORS } from "@/lib/categories";

function TokenAwareText({ text }: { text: string }) {
  const parts = useMemo(() => text.split(/(\[(?:EMAIL|PHONE|NAME|ADDRESS|ID)_\d+\])/g), [text]);
  return (
    <>
      {parts.map((part, i) =>
        /^\[(EMAIL|PHONE|NAME|ADDRESS|ID)_\d+\]$/.test(part) ? (
          <span
            key={i}
            className="pii-block mx-0.5 inline-block bg-ink px-1.5 py-[1px] align-middle font-mono text-[9.5px] font-semibold leading-tight text-mint-bright"
            style={{ animationDelay: `${600 + i * 70}ms` }}
          >
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export default function DemoCinema({
  kind,
  onClose,
}: {
  kind: "lease" | "offer";
  onClose: () => void;
}) {
  const router = useRouter();
  const [report, setReport] = useState<AuditReport | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const autoNavDoneRef = useRef(false);
  const startRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demo: kind }),
    })
      .then((r) => r.json())
      .then((data: AuditReport) => {
        if (!cancelled && data && Array.isArray(data.pages)) setReport(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [kind]);

  useEffect(() => {
    startRef.current = performance.now();
    autoNavDoneRef.current = false;
    let raf = 0;
    const tick = () => {
      const ms = performance.now() - startRef.current;
      setElapsed(Math.min(ms, 6600));
      if (ms < 6600) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [replayKey, kind]);

  // Auto-navigate shortly after completion
  useEffect(() => {
    if (elapsed >= 6600 && !autoNavDoneRef.current) {
      autoNavDoneRef.current = true;
      const timer = setTimeout(() => {
        router.push(`/audit?demo=${kind}`);
      }, 2300);
      return () => clearTimeout(timer);
    }
  }, [elapsed, kind, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const totalPages = report?.pageCount ?? (kind === "lease" ? 5 : 5);
  const totalPii = report?.pii.total ?? (kind === "lease" ? 7 : 4);
  const totalClauses = report?.clauses.length ?? 11;
  const targetScore = report?.riskScore ?? (kind === "lease" ? 68 : 93);

  const p = Math.min(1, elapsed / 6600);
  const pagesDone = Math.min(totalPages, Math.floor(Math.min(1, elapsed / 1500) * totalPages) + (elapsed > 300 ? 1 : 0));
  const piiDone = elapsed < 600 ? 0 : Math.min(totalPii, Math.round((elapsed / 2400) * totalPii));
  const flaggedDone = elapsed < 1500 ? 0 : Math.min(totalClauses, Math.floor(((elapsed - 1500) / 3600) * totalClauses));
  const scoreShown =
    elapsed < 3400 ? 0 : Math.round(targetScore * Math.min(1, (elapsed - 3400) / 2100));

  const activePageIdx = Math.min(totalPages - 1, Math.floor((elapsed / 6400) * totalPages));
  const pageText = report?.pages[activePageIdx] ?? "";

  // Break page into paragraph blocks for rendering with PII tokens and 3-wave highlights
  const blocks = useMemo(() => {
    return pageText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 14)
      .map((line, idx) => {
        const matched = report?.clauses.find((c) => {
          const qClean = c.exact_quote.replace(/\s+/g, " ").trim();
          const probe = qClean.slice(0, 38);
          return line.includes(probe) || qClean.includes(line.slice(0, 42)) || line.includes(qClean.slice(0, 22));
        });
        return { line, idx, matched };
      });
  }, [pageText, report]);

  const phaseLabel =
    elapsed < 1500
      ? "Extracting PDF text locally with PDF.js…"
      : elapsed < 3100
        ? "Masking names, emails & street addresses…"
        : elapsed < 5100
          ? "Scoring chunks against 12 risk categories…"
          : elapsed < 6500
            ? "Drafting counter-edits and computing Risk Score…"
            : "Audit complete. Opening the studio…";

  const tickets = (report?.clauses ?? []).filter((c) => c.severity === "high").slice(0, 3);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0B1314]/92 p-3 sm:p-6 backdrop-blur-sm">
      <div className="relative flex max-h-[94vh] w-full max-w-[1120px] flex-col border-2 border-paper/25 bg-[#F3EDE2] shadow-[0_30px_90px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-4 py-3 text-paper sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-mint-bright">
              <span className="h-2 w-2 animate-pulse rounded-full bg-mint-bright" />
              Demo upload · live simulation
            </span>
            <span className="hidden font-mono text-[11px] text-paper/60 sm:inline">
              {kind === "lease" ? "Maple_Court_Lease_2025.pdf" : "Kestrel_Intern_Offer.pdf"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setReplayKey((k) => k + 1)}
              className="flex items-center gap-1.5 border border-paper/25 px-2.5 py-1 font-mono text-[11px] text-paper hover:bg-paper/10"
              title="Replay demo upload"
            >
              <RotateCcw className="h-3 w-3" /> Replay
            </button>
            <button
              onClick={onClose}
              autoFocus
              className="flex items-center gap-1 border border-paper/25 px-2.5 py-1 font-mono text-[11px] text-paper hover:bg-coral hover:text-ink hover:border-coral"
            >
              <X className="h-3.5 w-3.5" /> Close
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full bg-paper-deep">
          <div
            className="h-full bg-coral transition-[width] duration-150"
            style={{ width: `${Math.round((elapsed / 6600) * 100)}%` }}
          />
        </div>

        {/* Stage */}
        <div key={`stage-${replayKey}`} className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[1.25fr_1fr]">
          {/* Left: PDF sheet */}
          <div className="relative flex items-center justify-center overflow-hidden bg-desk paper-texture p-5 sm:p-9 min-h-[360px]">
            <div className="absolute left-4 top-4 z-20 flex items-center gap-2 border border-ink bg-paper-bright px-2.5 py-1 font-mono text-[10px] uppercase shadow-[2px_2px_0_#121D1F]">
              <FileText className="h-3.5 w-3.5" />
              PDF Page {activePageIdx + 1} / {totalPages}
            </div>

            {/* Stacked pages behind */}
            <div className="pointer-events-none absolute h-[360px] w-[300px] sm:w-[370px] translate-x-4 translate-y-3 rotate-3 border border-ink/20 bg-[#EAE2D0]" />
            <div className="pointer-events-none absolute h-[360px] w-[300px] sm:w-[370px] translate-x-2 translate-y-1.5 rotate-1 border border-ink/20 bg-[#F4EFE4]" />

            <div className="cinema-doc-drop relative z-10 w-full max-w-[390px] min-h-[365px] border border-ink/30 bg-paper-bright p-5 shadow-[8px_10px_24px_rgba(18,29,31,0.16)] overflow-hidden">
              <div className="pointer-events-none cinema-beam absolute left-0 right-0 z-30 h-9 bg-gradient-to-b from-transparent via-mint-bright/50 to-mint/75 border-b-2 border-mint" />

              <div className="mb-3 border-b border-ink/20 pb-2 font-mono text-[9px] uppercase tracking-wider text-ink-muted flex justify-between">
                <span>ClauseLens · local text layer</span>
                <span>{kind === "lease" ? "LEASE" : "OFFER"}</span>
              </div>

              <div className="space-y-2 font-serif text-[11.5px] leading-[1.5] text-[#2B3738]" style={{ fontFamily: "Georgia, serif" }}>
                {!report ? (
                  Array.from({ length: 11 }).map((_, i) => (
                    <div key={i} className="h-2.5 bg-paper-deep" style={{ width: `${60 + ((i * 17) % 38)}%` }} />
                  ))
                ) : blocks.length === 0 ? (
                  <p className="text-xs text-ink-muted">Turning page…</p>
                ) : (
                  blocks.map((b) => {
                    const isHeading = /^(\d+\.|MAPLE|KESTREL)/.test(b.line) && b.line.length < 56;
                    const waveDelay = 1.55 + ((b.idx * 7) % 3) * 1.1; // 3 distinct waves at ~1.55s, 2.65s, 3.75s
                    if (!b.matched || elapsed < waveDelay * 1000 - 350) {
                      return (
                        <p key={`${activePageIdx}-${b.idx}`} className={isHeading ? "font-mono text-[10px] font-semibold tracking-wide text-ink" : ""}>
                          <TokenAwareText text={b.line.slice(0, 210)} />
                        </p>
                      );
                    }
                    return (
                      <p
                        key={`${activePageIdx}-${b.idx}-${replayKey}`}
                        className="wave-mark -mx-1 rounded-[2px] px-1 transition-all duration-500"
                        style={{
                          animationDelay: `${waveDelay}s`,
                          backgroundColor: `${SEVERITY_COLORS[b.matched.severity]}4D`,
                          boxShadow: `inset 3px 0 0 ${SEVERITY_COLORS[b.matched.severity]}`,
                        }}
                      >
                        <TokenAwareText text={b.line.slice(0, 210)} />
                      </p>
                    );
                  })
                )}
              </div>
            </div>

            {/* Masking legend */}
            <div className="absolute bottom-3 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink-muted">
              <span className="flex items-center gap-1.5 bg-paper/80 px-1.5 py-0.5">
                <span className="inline-block h-2.5 w-6 bg-ink" /> PII masked in browser
              </span>
              <span className="flex items-center gap-2 bg-paper/80 px-1.5 py-0.5">
                <span className="h-2 w-2 bg-coral" /> High
                <span className="h-2 w-2 bg-amber-cl" /> Med
                <span className="h-2 w-2 bg-cyan-cl" /> Low
              </span>
            </div>
          </div>

          {/* Right: counters + tickets */}
          <div className="flex flex-col justify-between border-t-2 border-ink bg-ink text-paper md:border-l-2 md:border-t-0">
            <div className="p-5 sm:p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mint-bright">{phaseLabel}</p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="border border-paper/15 bg-paper/[0.04] p-2.5">
                  <div className="font-mono text-2xl font-semibold text-paper">{pagesDone}<span className="text-sm text-paper/40">/{totalPages}</span></div>
                  <div className="mt-0.5 font-mono text-[9px] uppercase text-paper/55">Pages read</div>
                </div>
                <div className="border border-paper/15 bg-paper/[0.04] p-2.5">
                  <div className="font-mono text-2xl font-semibold text-mint-bright">{piiDone}</div>
                  <div className="mt-0.5 font-mono text-[9px] uppercase text-paper/55">PII masked</div>
                </div>
                <div className="border border-paper/15 bg-paper/[0.04] p-2.5">
                  <div className="font-mono text-2xl font-semibold text-coral">{flaggedDone}</div>
                  <div className="mt-0.5 font-mono text-[9px] uppercase text-paper/55">Flagged</div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-5 border border-paper/15 bg-[#182729] p-4">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#2B4245" strokeWidth="9" />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke={scoreShown >= 65 ? "#F26B4F" : "#E8A41C"}
                      strokeWidth="9"
                      strokeDasharray={`${(scoreShown / 100) * 264} 264`}
                      strokeLinecap="butt"
                    />
                  </svg>
                  <span className="absolute font-mono text-3xl font-semibold text-paper">{scoreShown}</span>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-paper/50">Risk Score / 100</div>
                  <div className="mt-1 text-xl font-bold leading-tight">
                    {scoreShown === 0 ? "Calculating…" : scoreShown >= 65 ? "Elevated risk" : scoreShown >= 40 ? "Heavy terms" : "Low friction"}
                  </div>
                  <p className="mt-1 text-xs text-paper/60">Deterministic TypeScript weights — never hallucinated.</p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {tickets.length > 0
                  ? tickets.map((t, i) => {
                      const showAt = 2800 + i * 850;
                      if (elapsed < showAt) return null;
                      return (
                        <div key={t.id} className="ticket-pop border-l-4 border-coral bg-paper/[0.06] px-3 py-2">
                          <div className="flex items-center justify-between font-mono text-[10px] text-coral">
                            <span>{t.category_label} · {t.section}</span>
                            <span>+{t.points} pts</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-snug text-paper/85">{t.plain_english}</p>
                        </div>
                      );
                    })
                  : null}
              </div>
            </div>

            <div className="border-t border-paper/15 bg-[#0F1B1D] p-4">
              {elapsed >= 6600 ? (
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-mint-bright">
                    <Check className="h-4 w-4" /> Ready — launching /audit with this report
                  </div>
                  <div className="mb-3 h-1 w-full overflow-hidden bg-paper/15">
                    <div className="h-full w-full animate-pulse bg-mint-bright" />
                  </div>
                  <button
                    onClick={() => router.push(`/audit?demo=${kind}`)}
                    className="flex w-full items-center justify-center gap-2 bg-mint-bright py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper"
                  >
                    Open full audit now <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs text-paper/65">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-mint" /> Simulated upload · zero files stored
                  </span>
                  <button
                    onClick={() => router.push(`/audit?demo=${kind}`)}
                    className="flex items-center gap-1 font-mono text-[11px] text-paper underline underline-offset-4 hover:text-mint-bright"
                  >
                    Skip <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
