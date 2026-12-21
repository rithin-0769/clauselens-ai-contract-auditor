import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" fill="currentColor" />
      <path d="M8 11H25M8 16H21M8 21H24M8 26H18" stroke="#F3EDE2" strokeWidth="2.2" />
      <path d="M13 16H29" stroke="#F26B4F" strokeWidth="3.2" />
      <circle cx="24" cy="21" r="8.5" fill="none" stroke="#A2F2C4" strokeWidth="3" />
      <path d="M30 28L35.5 33.5" stroke="#A2F2C4" strokeWidth="3.2" strokeLinecap="square" />
    </svg>
  );
}

export function SiteHeader({
  variant = "ink",
  active,
}: {
  variant?: "ink" | "paper";
  active?: "audit" | "compare" | "reports" | "home";
}) {
  const isInk = variant === "ink";
  return (
    <header
      className={`no-print relative z-30 border-b ${
        isInk ? "bg-ink text-paper border-[#283C3F]" : "bg-paper text-ink border-[#121D1F]/20"
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <LogoMark className={`h-9 w-9 ${isInk ? "text-[#1B2C2E]" : "text-ink"}`} />
          <div className="leading-none">
            <span className="text-[21px] font-bold tracking-[-0.04em]">
              Clause<span className={isInk ? "text-mint-bright" : "text-coral-deep"}>Lens</span>
            </span>
            <span className={`block font-mono text-[9px] tracking-[0.18em] mt-1 uppercase ${isInk ? "text-paper/55" : "text-ink-muted"}`}>
              Fine-Print Auditor
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 font-mono text-[12px] uppercase tracking-[0.08em]">
          <Link
            href="/audit"
            className={`px-3.5 py-2 border transition-colors ${
              active === "audit"
                ? isInk
                  ? "border-[#3A5356] bg-ink-2 text-mint-bright"
                  : "border-ink bg-paper-deep text-ink"
                : isInk
                  ? "border-transparent text-paper/80 hover:text-mint-bright"
                  : "border-transparent text-ink/80 hover:bg-paper-deep"
            }`}
          >
            Audit Studio
          </Link>
          <Link
            href="/compare"
            className={`px-3.5 py-2 border transition-colors ${
              active === "compare"
                ? isInk
                  ? "border-[#3A5356] bg-ink-2 text-mint-bright"
                  : "border-ink bg-paper-deep text-ink"
                : isInk
                  ? "border-transparent text-paper/80 hover:text-mint-bright"
                  : "border-transparent text-ink/80 hover:bg-paper-deep"
            }`}
          >
            Compare Offers
          </Link>
          <Link
            href="/reports"
            className={`px-3.5 py-2 border transition-colors ${
              active === "reports"
                ? isInk
                  ? "border-[#3A5356] bg-ink-2 text-mint-bright"
                  : "border-ink bg-paper-deep text-ink"
                : isInk
                  ? "border-transparent text-paper/80 hover:text-mint-bright"
                  : "border-transparent text-ink/80 hover:bg-paper-deep"
            }`}
          >
            Sample Reports
          </Link>
          <Link
            href="/#privacy"
            className={`px-3.5 py-2 border border-transparent transition-colors ${
              isInk ? "text-paper/80 hover:text-mint-bright" : "text-ink/80 hover:bg-paper-deep"
            }`}
          >
            Privacy
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={active === "audit" ? "/compare" : "/audit?demo=lease"}
            className={`btn-lift flex items-center gap-1.5 border px-3 py-2 font-mono text-[12px] font-semibold uppercase tracking-wide ${
              isInk
                ? "border-mint-bright bg-mint-bright text-ink"
                : "border-ink bg-ink text-paper-bright"
            }`}
          >
            {active === "audit" ? "Compare offers" : "Open studio"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
      {/* Mobile quick nav */}
      <div
        className={`flex md:hidden items-center justify-around border-t px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
          isInk ? "border-[#283C3F] text-paper/85" : "border-[#121D1F]/15 text-ink/80"
        }`}
      >
        <Link href="/audit" className="py-1">Audit</Link>
        <Link href="/compare" className="py-1">Compare</Link>
        <Link href="/reports" className="py-1">Reports</Link>
        <Link href="/#privacy" className="py-1">Privacy</Link>
      </div>
    </header>
  );
}
