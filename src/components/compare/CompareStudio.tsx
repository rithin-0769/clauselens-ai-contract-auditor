"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  FileUp,
  Mail,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { SiteHeader } from "@/components/brand";
import RiskGauge from "@/components/audit/RiskGauge";
import NegotiationModal from "@/components/audit/NegotiationModal";
import { UploadModal } from "@/components/audit/StudioModals";
import { persistAndOpenReport } from "@/components/intake/DocumentIntake";
import { SEVERITY_COLORS } from "@/lib/categories";
import type { AuditClause, AuditReport, CategoryKey } from "@/lib/types";

const COMPARE_ROWS: { cat: CategoryKey; title: string; blurb: string }[] = [
  { cat: "ip_assignment", title: "IP & Side Projects", blurb: "Who owns inventions, code, and personal projects?" },
  { cat: "non_compete", title: "Non-Compete & Non-Solicit", blurb: "Where can you work or freelance next?" },
  { cat: "compensation", title: "Pay, Bonus & Clawbacks", blurb: "Can they take bonus or stipend money back?" },
  { cat: "work_hours", title: "Hours, Overtime & Probation", blurb: "Unpaid crunches, overtime labels, or deferred rights." },
  { cat: "notice_period", title: "Notice & Termination", blurb: "Is ending the agreement mutual or one-sided?" },
  { cat: "liability", title: "Liability & Indemnity", blurb: "Do you personally underwrite company mistakes?" },
  { cat: "rights_waiver", title: "Arbitration & Speech Waivers", blurb: "Signing away court access or pay discussions?" },
  { cat: "unilateral", title: "Unilateral Changes", blurb: "Can they change duties, location, or terms on short notice?" },
  { cat: "privacy_entry", title: "Privacy & Equipment", blurb: "Monitoring, access, and device control." },
];

const RADAR_AXES: { label: string; cats: CategoryKey[] }[] = [
  { label: "IP Rights", cats: ["ip_assignment"] },
  { label: "Non-Compete", cats: ["non_compete"] },
  { label: "Pay / Clawbacks", cats: ["compensation"] },
  { label: "Hours & Exit", cats: ["work_hours", "notice_period"] },
  { label: "Liability", cats: ["liability"] },
  { label: "Waivers & Control", cats: ["rights_waiver", "unilateral"] },
];

function topClauseFor(report: AuditReport, cat: CategoryKey): AuditClause | undefined {
  return report.clauses
    .filter((c) => c.category === cat)
    .sort((a, b) => b.points - a.points)[0];
}

function axisScore(report: AuditReport, cats: CategoryKey[]): number {
  const sum = report.clauses
    .filter((c) => cats.includes(c.category))
    .reduce((s, c) => s + c.points, 0);
  return Math.min(100, sum * 4);
}

export default function CompareStudio({ presets }: { presets: AuditReport[] }) {
  const router = useRouter();
  const [offerA, setOfferA] = useState<AuditReport>(presets.find((p) => p.title.startsWith("Kestrel")) ?? presets[0]);
  const [offerB, setOfferB] = useState<AuditReport>(presets.find((p) => p.title.startsWith("Meridian")) ?? presets[1]);
  const [openRow, setOpenRow] = useState<string | null>("ip_assignment");
  const [uploadFor, setUploadFor] = useState<"A" | "B" | null>(null);
  const [negotiateFor, setNegotiateFor] = useState<"A" | "B" | null>(null);

  const winner = offerA.riskScore < offerB.riskScore ? "A" : offerB.riskScore < offerA.riskScore ? "B" : "tie";
  const scoreDiff = Math.abs(offerA.riskScore - offerB.riskScore);
  const lowerOffer = offerA.riskScore < offerB.riskScore ? offerA : offerB;
  const higherOffer = offerA.riskScore > offerB.riskScore ? offerA : offerB;

  const radarData = useMemo(
    () =>
      RADAR_AXES.map((axis) => ({
        axis: axis.label,
        offerA: axisScore(offerA, axis.cats),
        offerB: axisScore(offerB, axis.cats),
      })),
    [offerA, offerB],
  );

  function advantagePhrase(better: AuditReport, worse: AuditReport): string {
    const cleanerCats = COMPARE_ROWS.filter(
      (r) => !topClauseFor(better, r.cat) && topClauseFor(worse, r.cat),
    )
      .slice(0, 2)
      .map((r) => r.title.toLowerCase());
    if (cleanerCats.length > 0) {
      return `it carries no flagged terms on ${cleanerCats.join(" or ")} (overall contract risk ${better.riskScore}/100 vs ${worse.riskScore}/100)`;
    }
    return `its overall contract risk profile is lighter (${better.riskScore}/100 vs ${worse.riskScore}/100)`;
  }

  function openInStudio(r: AuditReport) {
    persistAndOpenReport(r);
    router.push("/audit?loaded=1");
  }

  const negReport = negotiateFor === "A" ? offerA : offerB;
  const benchmarkOffer = negotiateFor === "A" ? offerB : offerA;

  return (
    <div className="min-h-screen bg-paper paper-texture text-ink">
      <SiteHeader variant="ink" active="compare" />

      {/* Intro */}
      <section className="border-b border-ink/20 bg-paper">
        <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-coral-deep">Compare mode · Job &amp; internship offers</p>
              <h1 className="mt-2 text-[clamp(2rem,4.8vw,3.6rem)] font-bold leading-none tracking-[-0.045em]">
                Two offers. <span className="font-serif font-normal italic text-coral-deep">Side by side.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
                Sticker stipend is only half the story. Put two internship or new-grad offers next to each other to compare IP grabs, non-competes, clawbacks, and exit terms — then negotiate the weaker one toward the stronger benchmark.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const a = offerA;
                  setOfferA(offerB);
                  setOfferB(a);
                }}
                className="flex items-center gap-2 border border-ink bg-paper-bright px-3 py-2 font-mono text-xs font-semibold uppercase hover:bg-paper-deep"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> Swap A ↔ B
              </button>
            </div>
          </div>

          {/* Slot selectors */}
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(
              [
                ["A", offerA, setOfferA, "#F26B4F"] as const,
                ["B", offerB, setOfferB, "#7ECFA0"] as const,
              ] as const
            ).map(([slot, value, setter, accent]) => (
              <div key={slot} className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-paper-bright p-3.5">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center border border-ink font-mono text-lg font-bold text-ink"
                    style={{ backgroundColor: accent }}
                  >
                    {slot}
                  </span>
                  <div>
                    <label className="block font-mono text-[9.5px] uppercase tracking-wider text-ink-muted">Slot {slot} document</label>
                    <select
                      value={presets.some((p) => p.fileName === value.fileName) ? value.fileName : "custom"}
                      onChange={(e) => {
                        const chosen = presets.find((p) => p.fileName === e.target.value);
                        if (chosen) setter(chosen);
                      }}
                      className="max-w-[290px] bg-transparent text-sm font-bold text-ink outline-none"
                    >
                      {presets.map((p) => (
                        <option key={p.fileName} value={p.fileName}>
                          {p.title} (Risk {p.riskScore})
                        </option>
                      ))}
                      {!presets.some((p) => p.fileName === value.fileName) && (
                        <option value="custom">{value.title} (uploaded)</option>
                      )}
                    </select>
                  </div>
                </div>
                <button
                  onClick={() => setUploadFor(slot)}
                  className="flex items-center gap-1.5 border border-ink bg-paper px-3 py-2 font-mono text-[11px] font-semibold uppercase hover:bg-ink hover:text-paper-bright"
                >
                  <FileUp className="h-3.5 w-3.5" /> Upload / paste own
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Summary + radar */}
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {[offerA, offerB].map((o, idx) => {
            const isWinner = (winner === "A" && idx === 0) || (winner === "B" && idx === 1);
            return (
              <div key={`${idx}-${o.fileName}`} className="relative border-2 border-ink bg-paper-bright p-5 shadow-[5px_5px_0_#121D1F]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <span>Offer {idx === 0 ? "A" : "B"} · {o.docTypeLabel}</span>
                  {isWinner && (
                    <span className="flex items-center gap-1 bg-mint px-2 py-0.5 font-semibold text-ink">
                      <Trophy className="h-3 w-3" /> Lower risk
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold leading-snug tracking-tight">{o.title}</h2>
                <div className="mt-4 flex items-center gap-5">
                  <div className="w-32 shrink-0">
                    <RiskGauge score={o.riskScore} compact />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">High flags</span>
                      <strong className="font-mono text-coral-deep">{o.counts.high}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">Medium flags</span>
                      <strong className="font-mono">{o.counts.medium}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-muted">Low flags</span>
                      <strong className="font-mono">{o.counts.low}</strong>
                    </div>
                    <div className="flex items-center gap-1 pt-1 font-mono text-[10px] text-emerald-800">
                      <ShieldCheck className="h-3 w-3" /> {o.pii.total} PII tokens masked
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/15 pt-3">
                  <button
                    onClick={() => setNegotiateFor(idx === 0 ? "A" : "B")}
                    className="flex items-center gap-1.5 border border-ink bg-ink px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase text-paper-bright hover:bg-coral hover:text-ink hover:border-coral"
                  >
                    <Mail className="h-3 w-3" /> Negotiate {idx === 0 ? "A" : "B"}
                  </button>
                  <button
                    onClick={() => openInStudio(o)}
                    className="flex items-center gap-1 border border-ink/35 bg-paper px-2.5 py-1.5 font-mono text-[10px] uppercase hover:border-ink"
                  >
                    Full studio <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Radar overlay */}
          <div className="border-2 border-ink bg-paper-bright p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-coral-deep">Risk radar overlay</span>
              <span className="font-mono text-[9.5px] text-ink-muted">0–100 normalized</span>
            </div>
            <div className="mt-2 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="70%">
                  <PolarGrid stroke="#C9BFA9" />
                  <PolarAngleAxis
                    dataKey="axis"
                    tick={{ fontSize: 10, fill: "#121D1F", fontFamily: "var(--font-plex), monospace" }}
                  />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Offer A" dataKey="offerA" stroke="#E05A3D" fill="#F26B4F" fillOpacity={0.32} strokeWidth={2} isAnimationActive />
                  <Radar name="Offer B" dataKey="offerB" stroke="#2B8A58" fill="#7ECFA0" fillOpacity={0.45} strokeWidth={2} isAnimationActive />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-coral" /> A · {offerA.riskScore}</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-mint" /> B · {offerB.riskScore}</span>
            </div>
            <p className="mt-2 font-mono text-[9.5px] leading-relaxed text-ink-muted">
              Each axis = min(100, category risk points × 4). Further out = riskier.
            </p>
          </div>
        </div>

        {/* Verdict banner */}
        <div className="mt-5 flex flex-col items-start justify-between gap-3 border-2 border-ink bg-ink px-5 py-4 text-paper sm:flex-row sm:items-center">
          <div>
            {winner === "tie" ? (
              <p className="text-lg font-bold">Both offers land on the exact same risk score ({offerA.riskScore}/100).</p>
            ) : (
              <p className="text-lg font-bold">
                Offer {winner} ({lowerOffer.title}) scores{" "}
                <span className="text-mint-bright">{lowerOffer.riskScore}</span> —{" "}
                <span className="text-coral">{scoreDiff} points lighter</span> than{" "}
                {higherOffer.title} ({higherOffer.riskScore}).
              </p>
            )}
            <p className="mt-1 text-xs text-paper/65">
              Compare the specific rows below before deciding — an offer can be low on money traps and heavy on IP ownership.
            </p>
          </div>
          {winner !== "tie" && (
            <button
              onClick={() => setNegotiateFor(winner === "A" ? "B" : "A")}
              className="btn-lift shrink-0 border border-mint-bright bg-mint-bright px-4 py-2.5 font-mono text-xs font-semibold uppercase text-ink"
            >
              Negotiate {winner === "A" ? "B" : "A"} toward {winner}
            </button>
          )}
        </div>
      </section>

      {/* Head-to-head table */}
      <section className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-6">
        <div className="border-2 border-ink bg-paper-bright">
          <div className="grid grid-cols-12 border-b-2 border-ink bg-paper-deep px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider">
            <div className="col-span-4 lg:col-span-5">Offer A · {offerA.riskScore}</div>
            <div className="col-span-4 text-center lg:col-span-2">Head-to-head term</div>
            <div className="col-span-4 text-right lg:col-span-5">Offer B · {offerB.riskScore}</div>
          </div>

          {COMPARE_ROWS.map((row) => {
            const cA = topClauseFor(offerA, row.cat);
            const cB = topClauseFor(offerB, row.cat);
            const pA = cA?.points ?? 0;
            const pB = cB?.points ?? 0;
            const edge = pA === pB ? "Tie" : pA < pB ? "Edge: A" : "Edge: B";
            const isOpen = openRow === row.cat;

            return (
              <div key={row.cat} className="border-b border-ink/15 last:border-b-0">
                <div
                  onClick={() => setOpenRow(isOpen ? null : row.cat)}
                  className="grid cursor-pointer grid-cols-12 items-stretch gap-3 px-4 py-4 transition-colors hover:bg-paper/60"
                >
                  {/* Offer A cell */}
                  <div className="col-span-12 sm:col-span-5">
                    {cA ? (
                      <div>
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="px-1.5 py-0.5 font-bold uppercase" style={{ backgroundColor: SEVERITY_COLORS[cA.severity] }}>
                            {cA.severity} · +{cA.points}
                          </span>
                          <span className="text-ink-muted">{cA.section}</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink/90">{cA.plain_english}</p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-900">
                        <Check className="h-4 w-4" /> No aggressive clause detected here
                      </div>
                    )}
                  </div>

                  {/* Middle label */}
                  <div className="col-span-12 flex flex-row items-center justify-between gap-2 border-y border-ink/10 py-2 sm:col-span-2 sm:flex-col sm:justify-center sm:border-y-0 sm:py-0 sm:text-center">
                    <div>
                      <div className="text-sm font-bold text-ink">{row.title}</div>
                      <div className="hidden text-[10px] leading-snug text-ink-muted lg:block">{row.blurb}</div>
                    </div>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                        edge === "Edge: A" && winner !== "tie"
                          ? "border-coral bg-coral/15 text-ink"
                          : edge === "Edge: B"
                            ? "border-emerald-700 bg-mint-wash text-emerald-950"
                            : "border-ink/20 bg-paper text-ink-muted"
                      }`}
                    >
                      {edge} <span className="ml-1">{isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}</span>
                    </span>
                  </div>

                  {/* Offer B cell */}
                  <div className="col-span-12 sm:col-span-5 sm:text-right">
                    {cB ? (
                      <div className="flex flex-col items-start sm:items-end">
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="text-ink-muted">{cB.section}</span>
                          <span className="px-1.5 py-0.5 font-bold uppercase" style={{ backgroundColor: SEVERITY_COLORS[cB.severity] }}>
                            {cB.severity} · +{cB.points}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink/90">{cB.plain_english}</p>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-900">
                        <Check className="h-4 w-4" /> No aggressive clause detected here
                      </div>
                    )}
                  </div>
                </div>

                {/* Expandable exact quotes */}
                {isOpen && (
                  <div className="grid grid-cols-1 gap-3 border-t border-dashed border-ink/20 bg-paper px-4 py-4 sm:grid-cols-2">
                    {[cA, cB].map((clause, idx) => (
                      <div key={idx} className={`border p-3 ${idx === 0 ? "border-ink/20 bg-coral-wash/25" : "border-ink/20 bg-mint-wash/40"}`}>
                        <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase text-ink-muted">
                          <span>Offer {idx === 0 ? "A" : "B"} exact wording {clause ? `· page ${clause.page}` : ""}</span>
                        </div>
                        <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-ink">
                          {clause ? `“${clause.exact_quote.replace(/\s+/g, " ")}”` : "None of the matched clauses in this document touched this category."}
                        </p>
                        {clause && (
                          <div className="mt-2 border-t border-ink/10 pt-2 text-xs text-emerald-950">
                            <strong className="font-mono text-[10px] uppercase">Counter: </strong>
                            {clause.suggested_counter_edit}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {uploadFor && (
        <UploadModal
          onClose={() => setUploadFor(null)}
          onReport={(r) => {
            if (uploadFor === "A") setOfferA(r);
            else setOfferB(r);
            setUploadFor(null);
          }}
        />
      )}

      {negotiateFor && (
        <NegotiationModal
          report={negReport}
          clearedIds={[]}
          onClose={() => setNegotiateFor(null)}
          benchmarkName={benchmarkOffer.title}
          benchmarkAdvantage={advantagePhrase(benchmarkOffer, negReport)}
        />
      )}
    </div>
  );
}
