"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { SEVERITY_COLORS } from "@/lib/categories";
import { computeWordDiff } from "@/lib/diff";
import type { AuditReport, CategoryKey } from "@/lib/types";

export default function HomeRiskLab({ report }: { report: AuditReport }) {
  const router = useRouter();
  const [hoveredCat, setHoveredCat] = useState<CategoryKey | null>(null);
  const [clauseIdx, setClauseIdx] = useState(2); // Start on early termination penalty § 7
  const [mode, setMode] = useState<"side" | "diff">("diff");
  const [copied, setCopied] = useState(false);

  const chartData = useMemo(
    () =>
      report.categoryBreakdown.slice(0, 7).map((c) => ({
        category: c.category,
        name: c.label,
        points: c.points,
        topSeverity: c.topSeverity,
      })),
    [report],
  );

  const clause = report.clauses[clauseIdx] ?? report.clauses[0];
  const diff = useMemo(
    () => computeWordDiff(clause.exact_quote.replace(/\s+/g, " "), clause.suggested_counter_edit),
    [clause],
  );

  const previewClauses = useMemo(() => {
    const relevant = report.clauses.filter((c) => !hoveredCat || c.category === hoveredCat);
    if (hoveredCat) return relevant.slice(0, 3);
    // Default representative mix
    return [
      report.clauses.find((c) => c.severity === "high"),
      report.clauses.find((c) => c.category === "auto_renewal"),
      report.clauses.find((c) => c.severity === "low"),
    ].filter(Boolean) as typeof report.clauses;
  }, [hoveredCat, report]);

  function copyCounter() {
    void navigator.clipboard.writeText(clause.suggested_counter_edit).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="grid grid-cols-1 border-2 border-ink bg-paper-bright shadow-[8px_8px_0_#121D1F] lg:grid-cols-2">
      {/* Left: Recharts risk profile */}
      <div className="border-b-2 border-ink p-5 sm:p-7 lg:border-b-0 lg:border-r-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-deep">Risk profile · hover to test</div>
            <h3 className="mt-1 text-xl font-bold tracking-tight">Categories light up clauses.</h3>
          </div>
          <span className="border border-ink bg-coral px-2.5 py-1 font-mono text-xs font-bold">Score {report.riskScore}</span>
        </div>

        <div
          className="mt-5 h-[250px] w-full select-none"
          onMouseLeave={() => setHoveredCat(null)}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 34, bottom: 4, left: 8 }}
            >
              <XAxis type="number" hide domain={[0, "dataMax + 8"]} />
              <YAxis
                type="category"
                dataKey="name"
                width={96}
                tick={{ fontFamily: "var(--font-plex), monospace", fontSize: 11, fill: "#121D1F" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(18,29,31,0.05)" }}
                contentStyle={{
                  background: "#121D1F",
                  border: "1px solid #354D50",
                  color: "#F3EDE2",
                  fontFamily: "monospace",
                  fontSize: 12,
                  borderRadius: 0,
                }}
                labelStyle={{ color: "#F3EDE2" }}
                itemStyle={{ color: "#A2F2C4" }}
                formatter={(value) => [`${value} risk pts`, "Category points"]}
                labelFormatter={() => "Hover highlights matching quotes →"}
              />
              <Bar
                dataKey="points"
                barSize={18}
                isAnimationActive
                animationDuration={900}
                onMouseOver={(arg: unknown) => {
                  const obj = arg as { category?: CategoryKey; payload?: { category?: CategoryKey } };
                  const cat = obj?.category ?? obj?.payload?.category ?? null;
                  setHoveredCat(cat);
                }}
                onMouseOut={() => setHoveredCat(null)}
                onClick={(arg: unknown) => {
                  const obj = arg as { category?: CategoryKey; payload?: { category?: CategoryKey } };
                  const cat = obj?.category ?? obj?.payload?.category;
                  if (cat) router.push(`/audit?demo=lease&category=${cat}`);
                }}
                cursor="pointer"
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.category}
                    fill={SEVERITY_COLORS[entry.topSeverity]}
                    opacity={!hoveredCat || hoveredCat === entry.category ? 1 : 0.25}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
          {hoveredCat ? `Highlighting ${hoveredCat.replace("_", " ")} — click bar to filter in studio` : "Hover a bar to cross-highlight · Click to open filtered studio"}
        </p>

        {/* Cross-highlighted quote chips */}
        <div className="mt-4 space-y-2">
          {previewClauses.map((c) => {
            const isHot = hoveredCat === c.category;
            return (
              <div
                key={c.id}
                onMouseEnter={() => setHoveredCat(c.category)}
                onMouseLeave={() => setHoveredCat(null)}
                className={`border-l-4 px-3 py-2 transition-all duration-200 ${
                  isHot ? "scale-[1.015] border-ink bg-mint-wash shadow-[4px_4px_0_#121D1F]" : "bg-paper"
                }`}
                style={{ borderLeftColor: SEVERITY_COLORS[c.severity] }}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-ink-muted">
                  <span>
                    {c.section} · {c.category_label}
                  </span>
                  <span>p. {c.page}</span>
                </div>
                <p className="mt-0.5 line-clamp-2 font-mono text-[11px] text-ink">{c.exact_quote.replace(/\s+/g, " ")}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Side-by-side redline */}
      <div className="flex flex-col p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-deep">Side-by-side redline · interactive</div>
            <h3 className="mt-1 text-xl font-bold tracking-tight">{clause.category_label}</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setClauseIdx((i) => (i - 1 + report.clauses.length) % report.clauses.length)}
              className="border border-ink bg-paper p-1.5 hover:bg-paper-deep"
              aria-label="Previous clause"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 font-mono text-[11px] text-ink-muted">
              {clauseIdx + 1}/{report.clauses.length}
            </span>
            <button
              onClick={() => setClauseIdx((i) => (i + 1) % report.clauses.length)}
              className="border border-ink bg-paper p-1.5 hover:bg-paper-deep"
              aria-label="Next clause"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex border border-ink">
            <button
              onClick={() => setMode("diff")}
              className={`px-2.5 py-1.5 font-mono text-[10px] uppercase ${mode === "diff" ? "bg-ink text-paper-bright" : "bg-paper text-ink"}`}
            >
              Redline diff
            </button>
            <button
              onClick={() => setMode("side")}
              className={`px-2.5 py-1.5 font-mono text-[10px] uppercase ${mode === "side" ? "bg-ink text-paper-bright" : "bg-paper text-ink"}`}
            >
              Side-by-side
            </button>
          </div>
          <button
            onClick={copyCounter}
            className="flex items-center gap-1.5 border border-ink bg-paper px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase hover:bg-mint-wash"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        {mode === "diff" ? (
          <div className="mt-3 flex-1 border border-ink/25 bg-paper p-4 font-serif text-[14px] leading-relaxed" style={{ fontFamily: "Georgia, serif" }}>
            {diff.map((part, i) =>
              part.type === "del" ? (
                <del key={i} className="bg-coral/25 text-[#8F2B15] decoration-coral-deep/70">
                  {part.text}
                </del>
              ) : part.type === "add" ? (
                <ins key={i} className="bg-mint/40 text-[#0D3B22] no-underline decoration-emerald-700" style={{ boxShadow: "inset 0 -2px 0 #47a66f" }}>
                  {part.text}
                </ins>
              ) : (
                <span key={i} className="text-ink/75">
                  {part.text}
                </span>
              ),
            )}
          </div>
        ) : (
          <div className="mt-3 grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="border border-ink/20 bg-coral-wash/50 p-3">
              <div className="font-mono text-[10px] font-semibold uppercase text-coral-deep">Original · p.{clause.page}</div>
              <p className="mt-2 font-mono text-[11.5px] leading-relaxed text-ink">{clause.exact_quote}</p>
            </div>
            <div className="border border-emerald-800/30 bg-mint-wash p-3">
              <div className="font-mono text-[10px] font-semibold uppercase text-emerald-900">Proposed counter-edit</div>
              <p className="mt-2 text-xs leading-relaxed text-ink">{clause.suggested_counter_edit}</p>
            </div>
          </div>
        )}

        <div className="mt-3 border-l-3 border-amber-cl bg-amber-wash/50 px-3 py-2 text-xs text-ink/90" style={{ borderLeftWidth: 3 }}>
          <span className="font-mono text-[10px] font-bold uppercase text-ink">Plain English: </span>
          {clause.plain_english}
        </div>

        <Link
          href={`/audit?demo=lease&category=${clause.category}`}
          className="mt-4 flex items-center justify-center gap-2 border border-ink bg-ink px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-paper-bright hover:bg-coral hover:text-ink transition-colors"
        >
          Work on all {report.clauses.length} flags in the studio <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
