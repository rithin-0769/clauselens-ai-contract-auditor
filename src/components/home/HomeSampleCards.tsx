"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import DemoCinema from "@/components/intake/DemoCinema";

export default function HomeSampleCards({ leasePiiTotal }: { leasePiiTotal: number }) {
  const [cinema, setCinema] = useState<"lease" | "offer" | null>(null);

  return (
    <div>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-coral-deep">
        1-click demo mode — no file handy?
      </p>
      <h2 className="mt-2 text-2xl font-bold leading-tight tracking-[-0.03em]">
        Two tricky contracts, pre-loaded.
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Jump straight into a fully mapped side-by-side audit, or press <strong>Play demo</strong> to watch a live upload cinematic scan pages, redact PII, and highlight in waves.
      </p>

      <div className="mt-5 space-y-3">
        {[
          {
            kind: "lease" as const,
            title: "Maple Court Lease",
            meta: `5 pages · 11 flags · ${leasePiiTotal} PII masked`,
            score: "68",
            href: "/audit?demo=lease",
          },
          {
            kind: "offer" as const,
            title: "Kestrel Internship Offer",
            meta: "IP grab · non-compete · bonus clawback",
            score: "93",
            href: "/audit?demo=offer",
          },
        ].map((item) => (
          <div key={item.kind} className="border border-ink bg-paper-bright p-3 shadow-[3px_3px_0_#121D1F]">
            <Link href={item.href} className="group flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center border border-ink bg-coral font-mono text-lg font-bold text-ink">
                  {item.score}
                </span>
                <div>
                  <div className="font-semibold text-ink group-hover:underline">{item.title}</div>
                  <div className="font-mono text-[10px] text-ink-muted">{item.meta}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink" />
            </Link>
            <button
              type="button"
              onClick={() => setCinema(item.kind)}
              className="mt-2.5 flex w-full items-center justify-center gap-2 border border-ink bg-paper py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-ink hover:text-mint-bright"
            >
              <Play className="h-3 w-3 fill-current" /> Play demo upload cinematic
            </button>
          </div>
        ))}
      </div>

      {cinema && <DemoCinema kind={cinema} onClose={() => setCinema(null)} />}
    </div>
  );
}
