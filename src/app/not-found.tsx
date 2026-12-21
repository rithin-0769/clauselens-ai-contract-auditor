import Link from "next/link";
import { LogoMark } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-6 text-paper">
      <div className="w-full max-w-lg border-2 border-mint-bright bg-ink-2 p-8 text-center shadow-[8px_8px_0_#7ECFA0]">
        <LogoMark className="mx-auto h-12 w-12 text-[#1B2C2E]" />
        <p className="mt-5 font-mono text-xs uppercase tracking-[0.2em] text-mint-bright">404 · Clause not found</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-paper">That report link doesn&apos;t exist.</h1>
        <p className="mt-3 text-sm leading-relaxed text-paper/70">
          Shared links look like <code className="font-mono text-mint-bright">/report/cl-a1b2c3d4e5</code>. Check the URL for typos, or open one of our built-in sample audits instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3 font-mono text-xs font-semibold uppercase">
          <Link href="/audit?demo=lease" className="bg-mint-bright px-4 py-2.5 text-ink">
            Sample lease (68)
          </Link>
          <Link href="/reports" className="border border-paper/30 px-4 py-2.5 text-paper hover:border-mint-bright">
            All reports
          </Link>
          <Link href="/" className="px-4 py-2.5 text-paper/70 underline">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
