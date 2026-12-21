"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";

const SPARKLINES = [
  {
    label: "Penalty Fees",
    detail: "$5,845 exposure",
    color: "#F26B4F",
    points: "0,34 18,31 36,32 54,26 72,27 90,15 108,18 126,7",
    delay: "0s",
  },
  {
    label: "Deposit terms",
    detail: "$850 non-refundable",
    color: "#E8A41C",
    points: "0,24 22,22 44,26 66,14 88,19 106,9 126,11",
    delay: "1.4s",
  },
  {
    label: "Rights & waivers",
    detail: "120 miles away",
    color: "#7EC6D1",
    points: "0,35 20,34 40,29 60,30 80,18 102,14 126,5",
    delay: "2.8s",
  },
];

function pointOnArc(f: number, r = 88, cx = 120, cy = 124) {
  const angleDeg = 180 - f * 180;
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arcPath(f: number) {
  const clamped = Math.max(0.001, Math.min(1, f));
  const start = pointOnArc(0);
  const end = pointOnArc(clamped);
  const large = clamped > 0.5 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${88} ${88} 0 ${large} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export default function HeroRiskMachine() {
  const [seq, setSeq] = useState(0);
  const [score, setScore] = useState(0);
  const [linesShown, setLinesShown] = useState(0);
  const [landed, setLanded] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    const timers = [
      setTimeout(() => {
        setScore(0);
        setLinesShown(0);
        setLanded(false);
      }, 0),
      setTimeout(() => setLinesShown(1), 260),
      setTimeout(() => setLinesShown(2), 640),
      setTimeout(() => setLinesShown(3), 1020),
      setTimeout(() => setLanded(true), 2350),
    ];
    timersRef.current = timers;

    const start = performance.now() + 300;
    let raf = 0;
    const duration = 1950;
    const animate = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = 1 - Math.pow(1 - p, 3);
      setScore(Math.round(eased * 68));
      if (p < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [seq]);

  const frac = score / 100;
  const needleDeg = -90 + frac * 180;

  return (
    <div className="relative border border-[#354D50] bg-[#162426] shadow-[10px_10px_0_#0B1314]">
      {/* Terminal bar */}
      <div className="flex items-center justify-between border-b border-[#2D4346] px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/65">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-mint-bright shadow-[0_0_8px_#A2F2C4]" />
          Audit engine · live readout
        </span>
        <span className="hidden sm:inline">MAPLE_COURT_LEASE.PDF</span>
      </div>

      {/* Rising flagged lines */}
      <div className="space-y-2 px-5 pt-5">
        {[
          { text: "“…pay three (3) months rent as liquidated damages…”", tag: "HIGH +12", color: "text-[#F26B4F] border-[#F26B4F]/50 bg-[#F26B4F]/10" },
          { text: "“…$850.00 shall constitute a non-refundable reserve…”", tag: "HIGH +10", color: "text-[#F26B4F] border-[#F26B4F]/50 bg-[#F26B4F]/10" },
          { text: "“…binding arbitration 120 miles away, jury waived…”", tag: "HIGH +12", color: "text-[#F26B4F] border-[#F26B4F]/50 bg-[#F26B4F]/10" },
        ].map((item, i) =>
          linesShown > i ? (
            <div key={i} className="rise-mask">
              <div className="rise-item flex items-center justify-between gap-2 font-mono text-[11px] text-paper/85">
                <span className="truncate">{item.text}</span>
                <span className={`shrink-0 border px-1.5 py-0.5 text-[9px] font-semibold ${item.color}`}>{item.tag}</span>
              </div>
            </div>
          ) : null,
        )}
      </div>

      {/* Dial */}
      <div className="relative px-4 pt-1">
        <div className="mx-auto max-w-[300px]">
          <svg viewBox="0 0 240 150" className="w-full overflow-visible">
            {/* Track */}
            <path d="M 32 124 A 88 88 0 0 1 208 124" fill="none" stroke="#263A3D" strokeWidth="15" />
            {/* Zone ticks */}
            {Array.from({ length: 11 }).map((_, i) => {
              const pOuter = pointOnArc(i / 10, 103);
              const pInner = pointOnArc(i / 10, 96);
              return (
                <line
                  key={i}
                  x1={pOuter.x}
                  y1={pOuter.y}
                  x2={pInner.x}
                  y2={pInner.y}
                  stroke="#6E8688"
                  strokeWidth={i % 5 === 0 ? 2 : 1}
                />
              );
            })}
            {/* Active arc */}
            {score > 0 && <path d={arcPath(frac)} fill="none" stroke="#F26B4F" strokeWidth="15" strokeLinecap="butt" />}
            {/* Needle */}
            <g transform={`translate(120 124) rotate(${needleDeg})`}>
              <line x1="0" y1="0" x2="64" y2="0" stroke="#A2F2C4" strokeWidth="3" strokeLinecap="square" />
            </g>
            <circle cx="120" cy="124" r="6" fill="#A2F2C4" />
            <text x="28" y="145" fill="#8AA1A3" fontSize="10" fontFamily="monospace">0</text>
            <text x="198" y="145" fill="#8AA1A3" fontSize="10" fontFamily="monospace">100</text>
          </svg>
        </div>

        <div className="mt-1 text-center relative z-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-mint-bright/85">Risk Score</div>
          <div className="mt-1 text-[58px] font-bold leading-none tracking-[-0.05em] text-paper">
            {score}
            <span className="font-mono text-base font-normal tracking-normal text-paper/40">/100</span>
          </div>
        </div>

        {/* Rising headline landing */}
        <div className="rise-mask mt-3 border-y border-[#2D4346] py-2 text-center">
          <div className={landed ? "rise-item font-mono text-[12px] font-semibold uppercase tracking-[0.22em] text-mint-bright" : "font-mono text-[12px] uppercase tracking-[0.2em] text-paper/35"}>
            {landed ? "Risk Score 68 · Elevated" : "Scoring clauses…"}
          </div>
        </div>
      </div>

      {/* Sparklines redrawing */}
      <div className="space-y-2.5 px-5 py-4">
        {SPARKLINES.map((s) => (
          <div key={s.label} className="flex items-center gap-3">
            <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-wider text-paper/60">{s.label}</span>
            <svg viewBox="0 0 126 40" className="h-7 flex-1" preserveAspectRatio="none">
              <line x1="0" y1="38" x2="126" y2="38" stroke="#263A3D" strokeWidth="1" />
              <path
                key={`${seq}-${s.label}`}
                className="spark-path"
                d={`M ${s.points.trim().split(/\s+/).join(" L ")}`}
                pathLength={100}
                fill="none"
                stroke={s.color}
                strokeWidth="2.4"
                style={{ animationDelay: s.delay }}
              />
            </svg>
            <span className="w-28 shrink-0 text-right font-mono text-[10px]" style={{ color: s.color }}>
              {s.detail}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[#2D4346] bg-[#111C1E] px-4 py-3">
        <button
          onClick={() => setSeq((s) => s + 1)}
          className="flex items-center gap-1.5 font-mono text-[11px] text-paper/70 hover:text-mint-bright"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Replay
        </button>
        <Link
          href="/audit?demo=lease"
          className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-mint-bright hover:underline"
        >
          Open this audit <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="pointer-events-none absolute -right-3 -top-3 hidden rotate-6 border border-ink bg-mint-bright px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-ink shadow-[3px_3px_0_#121D1F] sm:flex sm:items-center sm:gap-1">
        <Sparkles className="h-3 w-3" /> Deterministic score
      </div>
    </div>
  );
}
