"use client";

import { useEffect, useRef, useState } from "react";

export function SliceHeading({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const slices = [
    { clip: "inset(0% 0 75% 0)", x: -150, delay: 0 },
    { clip: "inset(25% 0 50% 0)", x: 130, delay: 70 },
    { clip: "inset(50% 0 25% 0)", x: -120, delay: 140 },
    { clip: "inset(75% 0 0% 0)", x: 165, delay: 210 },
  ];

  return (
    <div ref={ref} className={`relative select-none ${className}`} role="heading" aria-level={2} aria-label={text}>
      <span className="invisible block">{text}</span>
      {slices.map((s, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="slice-band absolute inset-0 block"
          style={{
            clipPath: s.clip,
            transform: visible ? "translateX(0px)" : `translateX(${s.x}px)`,
            opacity: visible ? 1 : 0.12,
            transitionDelay: `${s.delay}ms`,
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
}

const VERBS = [
  {
    word: "EXTRACT",
    tag: "PDF.js · Mammoth",
    code: "page.getTextContent()",
    desc: "PDFs are read page by page in your browser. Text items are grouped by their vertical coordinates (y-buckets, 3.2px tolerance) so two columns never scramble into word soup.",
    metric: "Per-page text layer preserved",
  },
  {
    word: "MASK",
    tag: "PII stripping",
    code: "maskPII(joinedPages)",
    desc: "Names after labels, street addresses, emails, phone numbers, and SSN-style IDs are replaced with stable tokens like [NAME_1] in JavaScript — before any fetch to /api/audit.",
    metric: "Tokens are idempotent on re-masking",
  },
  {
    word: "CHUNK",
    tag: "Offset-preserving splitter",
    code: "chunkPages(maskedPages)",
    desc: "The chunker splits on numbered sections (§, Article, 4.2) with exact character offsets into the source page, splitting only oversized sections on sentence boundaries.",
    metric: "100% of quotes verified verbatim",
  },
  {
    word: "SCORE",
    tag: "Deterministic weights",
    code: "min(100, Σ weight × factor)",
    desc: "An LLM can suggest categories — it never computes the score. TypeScript multiplies fixed category weights by severity factors (1.0 / 0.6 / 0.25) and sums them.",
    metric: "Same report in = same score out",
  },
  {
    word: "DIFF",
    tag: "Word-level LCS",
    code: "computeWordDiff(a, b)",
    desc: "Every counter-edit is a real drop-in replacement clause. A longest-common-subsequence diff marks exact deletions in coral and additions in mint, side by side.",
    metric: "No vague 'consider revising' advice",
  },
  {
    word: "NEGOTIATE",
    tag: "Drafts with receipts",
    code: "buildNegotiationEmail()",
    desc: "One click builds a polite, firm email quoting your exact flagged passages, section numbers, page numbers, and proposed replacements — ready for landlord, recruiter, or client.",
    metric: "Editable in modal, export as .txt",
  },
];

export function FocusVerbs() {
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [progress, setProgress] = useState<number[]>(VERBS.map(() => 0));
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let raf = 0;
    const compute = () => {
      const targetY = window.innerHeight * 0.46;
      const next: number[] = [];
      let bestIdx = 0;
      let bestVal = -1;
      itemRefs.current.forEach((el, idx) => {
        if (!el) {
          next.push(0);
          return;
        }
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - targetY);
        const closeness = Math.max(0, Math.min(1, 1 - dist / 330));
        next.push(closeness);
        if (closeness > bestVal) {
          bestVal = closeness;
          bestIdx = idx;
        }
      });
      setProgress(next);
      setActiveIdx(bestIdx);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(compute);
    };
    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const current = VERBS[activeIdx];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-coral-deep">03 / Inside the machine</p>
        <h3 className="mt-3 text-3xl font-bold leading-[1.06] tracking-[-0.04em] sm:text-4xl">
          Built like a system. <br />
          <span className="font-serif italic font-normal text-coral-deep">Reads like a person.</span>
        </h3>

        <div className="mt-7 border-2 border-ink bg-paper-bright p-6 shadow-[6px_6px_0_#121D1F]">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <span>Step 0{activeIdx + 1} / 06</span>
            <span className="bg-mint-wash px-2 py-0.5 text-ink">{current.tag}</span>
          </div>
          <div className="mt-3 font-mono text-sm font-semibold text-coral-deep">{current.code}</div>
          <p className="mt-3 text-sm leading-relaxed text-ink/85">{current.desc}</p>
          <div className="mt-4 border-t border-ink/15 pt-3 font-mono text-[11px] text-ink-muted">↳ {current.metric}</div>
          <div className="mt-4 h-1.5 w-full bg-paper-deep">
            <div
              className="h-full bg-ink transition-all duration-300"
              style={{ width: `${((activeIdx + 1) / VERBS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="py-4 lg:py-20">
        {VERBS.map((v, i) => {
          const p = progress[i] ?? 0;
          return (
            <div
              key={v.word}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              className="py-9 sm:py-14 lg:py-16"
              style={{
                filter: `blur(${((1 - p) * 8).toFixed(2)}px)`,
                opacity: 0.16 + p * 0.84,
                transform: `translateY(${((1 - p) * 38).toFixed(1)}px)`,
              }}
            >
              <div className="flex items-baseline gap-3 font-mono text-xs text-coral-deep">
                <span>0{i + 1}</span>
                <span className="h-px w-8 bg-coral-deep/50" />
                <span className="text-ink-muted">{v.tag}</span>
              </div>
              <div className="mt-1 text-[clamp(3.4rem,10vw,7.5rem)] font-bold leading-[0.92] tracking-[-0.06em] text-ink">
                {v.word}
                <span className="text-coral">.</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
