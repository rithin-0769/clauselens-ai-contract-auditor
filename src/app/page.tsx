import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  FileSearch,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  SplitSquareHorizontal,
} from "lucide-react";
import { buildSampleReport } from "@/lib/audit-pipeline";
import { LogoMark, SiteHeader } from "@/components/brand";
import HeroRiskMachine from "@/components/home/HeroRiskMachine";
import DocumentIntake from "@/components/intake/DocumentIntake";
import HomeSampleCards from "@/components/home/HomeSampleCards";
import { FocusVerbs, SliceHeading } from "@/components/home/MotionSections";
import HomeRiskLab from "@/components/home/HomeRiskLab";
import { MintTrailCanvas, PiiPlayground } from "@/components/home/PrivacyLab";

const RAIL_ITEMS = [
  "AUTO-RENEWAL LOCK-INS",
  "IP ON SIDE PROJECTS",
  "DEPOSIT DEDUCTIONS",
  "BONUS CLAWBACKS",
  "UNPAID OVERTIME",
  "12-HOUR HOME ENTRY",
  "NOTICE TRAPS",
  "120-MILE ARBITRATION",
];

export default function HomePage() {
  const lease = buildSampleReport("lease");

  const swatches = [
    {
      code: "#F26B4F",
      bg: "#F26B4F",
      name: "Severity Coral",
      label: "HIGH · Redline first",
      rule: "100% of category weight",
      countText: `${lease.counts.high} clauses on sample lease`,
      quote: "“…three (3) months’ rent ($5,550)…”",
      href: "/audit?demo=lease&severity=high",
      cta: "See the high flags",
    },
    {
      code: "#E8A41C",
      bg: "#E8A41C",
      name: "Margin Amber",
      label: "MEDIUM · Negotiate",
      rule: "60% of category weight (rounded)",
      countText: `${lease.counts.medium} clauses on sample lease`,
      quote: "“…automatically renew for 12 months…”",
      href: "/audit?demo=lease&severity=medium",
      cta: "See the medium flags",
    },
    {
      code: "#7EC6D1",
      bg: "#7EC6D1",
      name: "Footnote Cyan",
      label: "LOW · Watch & clarify",
      rule: "25% of category weight (min 2 pts)",
      countText: `${lease.counts.low} clauses on sample lease`,
      quote: "“…home occupations prohibited…”",
      href: "/audit?demo=lease&severity=low",
      cta: "See the low flags",
    },
    {
      code: "#7ECFA0",
      bg: "#7ECFA0",
      name: "Redline Mint",
      label: "CLEARED · Counter-edit applied",
      rule: "0 points in negotiated projection",
      countText: "Lights up when you apply edits",
      quote: "“…capped at one (1) month’s rent.”",
      href: "/audit?demo=lease&applyRedlines=1",
      cta: "See all edits applied",
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Deep ink hero */}
      <div className="bg-ink text-paper">
        <SiteHeader variant="ink" active="home" />
        <section className="relative overflow-hidden ink-grid-bg pb-36 pt-12 sm:pt-16">
          <div className="pointer-events-none absolute -right-20 top-6 select-none font-mono text-[15rem] font-bold leading-none tracking-tighter text-paper/[0.03]">
            §§
          </div>

          <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.12fr_1fr] lg:gap-10">
            <div>
              <div className="rise-mask">
                <div className="rise-item inline-flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em]" style={{ animationDelay: "0.05s" }}>
                  <span className="border border-mint-bright/40 bg-mint-bright/10 px-2.5 py-1 text-mint-bright">Issue № 01</span>
                  <span className="text-paper/65">Lease · Job offer · Freelance contract</span>
                </div>
              </div>

              <h1 className="mt-7 text-[clamp(3rem,7.2vw,6.1rem)] font-bold leading-[0.95] tracking-[-0.055em] text-paper">
                <span className="rise-mask">
                  <span className="rise-item" style={{ animationDelay: "0.12s" }}>
                    Fine print,
                  </span>
                </span>
                <span className="rise-mask">
                  <span className="rise-item" style={{ animationDelay: "0.26s" }}>
                    underlined in
                  </span>
                </span>
                <span className="rise-mask pb-2">
                  <span className="rise-item font-serif font-normal italic tracking-[-0.02em] text-mint-bright text-[1.08em]" style={{ animationDelay: "0.42s" }}>
                    plain English.
                  </span>
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-paper/75 sm:text-lg">
                Nearly everyone signs leases, internship letters, and freelance PDFs they haven&apos;t fully read. ClauseLens maps red flags straight onto your document, scores risk 0–100 by math (never by mood), and writes the counter-edits to send back.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#upload-card"
                  className="flex items-center gap-2 border border-mint-bright bg-mint-bright px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-transform hover:-translate-y-0.5"
                >
                  Audit my contract <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/audit?demo=lease"
                  className="flex items-center gap-2 border border-paper/30 bg-paper/[0.04] px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper hover:border-mint-bright hover:text-mint-bright"
                >
                  Sample lease audit · 68
                </Link>
              </div>

              <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-paper/15 pt-5 font-mono text-[10px] uppercase tracking-wider text-paper/60">
                <div>
                  <div className="text-lg font-bold text-paper">12</div>
                  risk categories
                </div>
                <div>
                  <div className="text-lg font-bold text-mint-bright">In-browser</div>
                  PDF &amp; DOCX parsing
                </div>
                <div>
                  <div className="text-lg font-bold text-paper">Deterministic</div>
                  0–100 scoring
                </div>
              </div>
            </div>

            <HeroRiskMachine />
          </div>
        </section>
      </div>

      {/* Overlapping cream upload card */}
      <div id="upload-card" className="relative z-20 bg-paper paper-texture pb-14">
        <div className="mx-auto -mt-20 max-w-[1220px] px-4 sm:px-6">
          <div className="border-2 border-ink bg-paper-bright shadow-[10px_10px_0_#121D1F]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-paper-deep px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em]">
              <span className="flex items-center gap-2 font-semibold">
                <FileSearch className="h-4 w-4" /> Intake desk · Drop in, clarity out
              </span>
              <span className="flex items-center gap-1.5 text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5" /> Files never stored on disk
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr]">
              <div className="p-5 sm:p-7 lg:border-r-2 lg:border-ink">
                <DocumentIntake showSamples={false} />
              </div>

              <div className="flex flex-col justify-between border-t border-ink/20 bg-paper p-5 sm:p-7 lg:border-t-0">
                <HomeSampleCards leasePiiTotal={lease.pii.total} />

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-ink/20 pt-4">
                  <Link href="/compare" className="font-mono text-[11px] font-semibold uppercase text-ink underline decoration-coral decoration-2 underline-offset-4 hover:text-coral-deep">
                    Compare two offers →
                  </Link>
                  <Link href="/report/sample-lease" className="font-mono text-[11px] text-ink-muted hover:text-ink">
                    Sample read-only report
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pale dot rail */}
        <div className="dot-rail mt-8 border-y-2 border-ink py-3 marquee-wrap">
          <div className="marquee-track font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/75">
            {[...RAIL_ITEMS, ...RAIL_ITEMS].map((item, i) => (
              <span key={i} className="inline-flex items-center">
                <span className="px-6">{item}</span>
                <span className="inline-block h-3 w-3 rounded-full bg-[#FAF7F0] ring-1 ring-ink/25" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Four severity swatches */}
      <section className="bg-paper paper-texture py-20">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-coral-deep">01 / Four severity swatches</p>
              <h2 className="mt-3 text-[clamp(2.2rem,4.6vw,3.8rem)] font-bold leading-[1.02] tracking-[-0.045em]">
                Four inks. <span className="font-serif font-normal italic text-coral-deep">Zero guesswork.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-muted">
              Every highlight on the page is one of these four inks. The fourth one — mint — is earned by applying your counter-edits. Click a swatch to open the studio filtered to it.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {swatches.map((s, i) => (
              <Link
                key={s.code}
                href={s.href}
                className="btn-lift group flex flex-col border-2 border-ink bg-paper-bright shadow-[5px_5px_0_#121D1F] overflow-hidden"
              >
                <div className="flex h-40 flex-col justify-between p-4" style={{ backgroundColor: s.bg, color: "#121D1F" }}>
                  <div className="flex items-center justify-between font-mono text-xs font-semibold">
                    <span>SW-0{i + 1}</span>
                    <span>{s.code}</span>
                  </div>
                  <div className="font-serif text-lg italic leading-snug">
                    {s.quote}
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-lg font-bold tracking-tight">{s.name}</div>
                    <div className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">{s.label}</div>
                    <div className="mt-3 font-mono text-[11px] text-ink/80">{s.rule}</div>
                    <div className="mt-2 text-xs font-medium text-ink/75">{s.countText}</div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-ink/15 pt-3 font-mono text-[11px] font-semibold uppercase text-ink group-hover:text-coral-deep">
                    {s.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Two-ink marquee */}
      <section className="relative overflow-hidden bg-paper py-14" aria-hidden="true">
        <div className="w-[110%] -ml-[5%] -rotate-[1.8deg] border-y-2 border-ink bg-ink py-4 marquee-wrap shadow-[0_8px_0_rgba(18,29,31,0.12)]">
          <div className="marquee-track font-mono text-lg font-semibold uppercase tracking-[0.16em] text-paper">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="mx-6">
                THE FINE PRINT IS A DESIGN CHOICE <span className="mx-4 text-coral">✦</span> RISK SCORED IN TYPESCRIPT, NOT VIBES <span className="mx-4 text-mint-bright">✦</span> SIDE PROJECTS STAY YOURS <span className="mx-4 text-coral">✦</span>
              </span>
            ))}
          </div>
        </div>
        <div className="relative z-10 -mt-2 w-[110%] -ml-[5%] rotate-[1.6deg] border-y-2 border-ink bg-mint py-3 marquee-wrap">
          <div className="marquee-track reverse font-mono text-sm font-semibold uppercase tracking-[0.2em] text-ink">
            {Array.from({ length: 7 }).map((_, i) => (
              <span key={i} className="mx-5">
                AUTO-RENEWAL ≠ FOREVER <span className="mx-4">●</span> NON-REFUNDABLE ≠ NORMAL <span className="mx-4">●</span> UNPAID OVERTIME ≠ INTERNSHIP <span className="mx-4">●</span> 68 → NEGOTIATE <span className="mx-4">●</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Sliced intro + spatial audit lab */}
      <section className="bg-paper paper-texture py-20">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-coral-deep">02 / Spatial mapping, not chat</p>
          <div className="mt-4 max-w-5xl">
            <SliceHeading
              text="Clauses, not chat bubbles."
              className="text-[clamp(2.1rem,6.2vw,5.4rem)] font-bold leading-[1.06] tracking-[-0.05em]"
            />
          </div>
          <div className="mb-10 mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <p className="max-w-2xl text-base leading-relaxed text-ink/80">
              Instead of dumping a wall of AI prose, ClauseLens highlights exact passages on your document pages and links every flag to plain-English meaning, why it bites, and a drop-in counter-edit.
            </p>
            <div className="flex items-center gap-4 font-mono text-[11px] uppercase text-ink-muted">
              <span className="flex items-center gap-1.5"><SplitSquareHorizontal className="h-3.5 w-3.5" /> Side-by-side</span>
              <span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" /> Linked by section</span>
            </div>
          </div>

          <HomeRiskLab report={lease} />
        </div>
      </section>

      {/* Scroll-focus verbs */}
      <section className="border-y border-ink/15 bg-paper-deep/70 paper-texture py-24">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6">
          <FocusVerbs />
        </div>
      </section>

      {/* Nothing Is Uploaded with mint cursor trail */}
      <section id="privacy" className="relative overflow-hidden bg-ink py-28 text-paper">
        <MintTrailCanvas />

        <div className="relative z-10 mx-auto max-w-[1260px] px-4 sm:px-6">
          <div className="pointer-events-none mb-12">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-mint-bright">
              <Lock className="h-3.5 w-3.5" /> 04 / Privacy by construction · move your cursor
            </p>
            <h2 className="mt-5 text-[clamp(3rem,8vw,6.8rem)] font-bold leading-[0.94] tracking-[-0.055em] text-paper">
              Nothing <span className="font-serif font-normal italic tracking-[-0.02em] text-mint-bright">Is Uploaded</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-paper/80 sm:text-lg">
              Your PDF or Word file is never uploaded as a file. It is unpacked in memory inside this browser tab — and the personal identifiers are already gone before clause text ever hits an API route.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-start">
            <div className="space-y-4">
              {[
                {
                  icon: Eye,
                  title: "Raw files stay on your device",
                  body: "PDF.js and Mammoth run client-side. No S3 buckets, no temp uploads folder, no cloud OCR queue — your binary file is never written to server disk.",
                },
                {
                  icon: ShieldCheck,
                  title: "PII becomes [NAME_1] before the wire",
                  body: "Labels like Tenant:, Candidate:, and street patterns get masked in JS first. Our server also runs an idempotent second masking pass as defense-in-depth.",
                },
                {
                  icon: Scale,
                  title: "Sharing is explicit and redacted",
                  body: "Read-only links only exist when you click 'Share'. They store the redacted clause report — never your PDF — so a friend can read findings without an account.",
                },
              ].map((item) => (
                <div key={item.title} className="border border-paper/20 bg-ink-2/85 p-5 backdrop-blur-[2px]">
                  <div className="flex items-center gap-3">
                    <item.icon className="h-5 w-5 text-mint-bright" />
                    <h3 className="text-lg font-semibold text-paper">{item.title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-paper/70">{item.body}</p>
                </div>
              ))}
              <p className="font-mono text-[11px] leading-relaxed text-paper/50">
                Engine note: With OPENAI_API_KEY or ANTHROPIC_API_KEY set, only masked clause chunks go to the LLM under a strict JSON schema. Without keys (like this demo), our deterministic rules engine scores the masked chunks — zero hallucinated quotes.
              </p>
            </div>

            <PiiPlayground />
          </div>
        </div>
      </section>

      {/* Sample reports + compare CTA */}
      <section className="bg-paper paper-texture py-20">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Link href="/compare" className="btn-lift group border-2 border-ink bg-paper-bright p-6 shadow-[5px_5px_0_#121D1F] md:col-span-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-deep">Head-to-head</div>
              <h3 className="mt-3 text-2xl font-bold leading-tight tracking-tight">Compare two job offers side-by-side.</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Overlay risk radar, head-to-head term table, and negotiate a weaker offer toward a better benchmark. Upload your own two offers too.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase text-ink group-hover:text-coral-deep">
                Open Compare <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>

            <Link href="/report/sample-lease" className="btn-lift group border-2 border-ink bg-ink p-6 text-paper shadow-[5px_5px_0_#F26B4F] md:col-span-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mint-bright">Read-only snapshot</div>
              <h3 className="mt-3 text-2xl font-bold leading-tight tracking-tight">Sample lease report · 68</h3>
              <p className="mt-3 text-sm leading-relaxed text-paper/70">
                Exactly what your landlord or a friend sees when you share a read-only link — scores, exact quotes, breakdowns, and redlines, with PII masked.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase text-mint-bright">
                View report <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>

            <Link href="/reports" className="btn-lift group border-2 border-ink bg-mint p-6 text-ink shadow-[5px_5px_0_#121D1F] md:col-span-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/70">Library</div>
              <h3 className="mt-3 text-2xl font-bold leading-tight tracking-tight">Browse sample &amp; shared reports.</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink/85">
                Three built-in audits (lease 68, internship 93, clean offer 14) plus recent read-only snapshots shared by studio users.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase text-ink">
                Open report shelf <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[1260px] flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <LogoMark className="h-9 w-9 text-[#1B2C2E]" />
            <div>
              <div className="text-lg font-bold tracking-tight text-paper">
                Clause<span className="text-mint-bright">Lens</span>
              </div>
              <p className="max-w-md text-xs text-paper/55">
                Comprehension &amp; drafting tool — not a law firm and not legal advice. When in doubt, talk to a local attorney or tenant union.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-wider text-paper/75">
            <Link href="/audit" className="hover:text-mint-bright">Audit</Link>
            <Link href="/compare" className="hover:text-mint-bright">Compare</Link>
            <Link href="/reports" className="hover:text-mint-bright">Reports</Link>
            <Link href="/api/audit" className="hover:text-mint-bright">JSON Schema</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
