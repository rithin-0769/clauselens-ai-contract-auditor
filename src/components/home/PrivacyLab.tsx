"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, MousePointer2, ShieldCheck, Sparkles } from "lucide-react";
import { maskPII } from "@/lib/pii";

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  hue: string;
}

const MINTS = ["#A2F2C4", "#7ECFA0", "#D4FCE5", "#5EBE8B"];

export function MintTrailCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = wrap.clientWidth;
    let height = wrap.clientHeight;
    const resize = () => {
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const dots: Dot[] = [];
    const spawn = (x: number, y: number, count = 3, spread = 1.6) => {
      for (let i = 0; i < count; i++) {
        dots.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * spread,
          vy: -0.35 - Math.random() * spread,
          r: 2 + Math.random() * 4.2,
          life: 0,
          maxLife: 55 + Math.random() * 55,
          hue: MINTS[Math.floor(Math.random() * MINTS.length)],
        });
      }
      if (dots.length > 600) dots.splice(0, dots.length - 600);
    };

    let lastX = width * 0.3;
    let lastY = height * 0.5;
    const onMove = (e: PointerEvent) => {
      const rect = wrap.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dist = Math.hypot(x - lastX, y - lastY);
      if (dist > 6) {
        spawn(x, y, 4, 2.2);
        lastX = x;
        lastY = y;
      }
    };
    const host = wrap.parentElement ?? wrap;
    const onDown = (e: Event) => {
      const pe = e as PointerEvent;
      const rect = wrap.getBoundingClientRect();
      spawn(pe.clientX - rect.left, pe.clientY - rect.top, 22, 4);
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onDown);

    let frame = 0;
    let raf = 0;
    const loop = () => {
      frame++;
      // Gentle ambient emitter on a slow sine path so section is alive even untouched
      if (frame % 5 === 0) {
        const t = frame * 0.008;
        spawn(width * (0.5 + 0.38 * Math.cos(t)), height * (0.52 + 0.3 * Math.sin(t * 1.7)), 1, 0.5);
      }
      ctx.clearRect(0, 0, width, height);
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.life += 1;
        if (d.life > d.maxLife) {
          dots.splice(i, 1);
          continue;
        }
        d.x += d.vx;
        d.y += d.vy;
        d.vy -= 0.005;
        const alpha = 1 - d.life / d.maxLife;
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = d.hue;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}

const SAMPLE_PII = `Tenant: Daniel Mercer (daniel.mercer@mailbox.com, phone (312) 555-0194), renting 1428 Birchwood Avenue, Unit 4C. Mail invoices to my SSN 412-89-3310.`;

export function PiiPlayground() {
  const [input, setInput] = useState(SAMPLE_PII);
  const [output, setOutput] = useState<string | null>(null);
  const [maskedCount, setMaskedCount] = useState<number | null>(null);

  function runMask(value: string) {
    const res = maskPII(value);
    setOutput(res.text);
    setMaskedCount(res.pii.total);
  }

  return (
    <div className="relative z-10 border border-paper/25 bg-[#172729] p-5 sm:p-6 shadow-[6px_6px_0_#7ECFA0]">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-mint-bright">
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" /> Live masking test
        </span>
        <span className="text-paper/50">Runs in your tab</span>
      </div>

      <label className="mt-4 block font-mono text-[10px] uppercase tracking-wider text-paper/60">
        Try editing or pasting a line with a name / email / address:
      </label>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={3}
        className="mt-2 w-full resize-y border border-paper/20 bg-[#0F1B1D] p-3 font-mono text-xs leading-relaxed text-paper outline-none focus:border-mint-bright"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          onClick={() => runMask(input)}
          className="btn-lift flex items-center gap-2 border border-mint-bright bg-mint-bright px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink"
        >
          <Sparkles className="h-3.5 w-3.5" /> Mask it right here
        </button>
        {maskedCount !== null && (
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-mint-bright">
            <Lock className="h-3 w-3" /> {maskedCount} identifiers → tokens · 0 network calls
          </span>
        )}
      </div>

      {output !== null && (
        <div className="mt-4 border border-mint/40 bg-mint/10 p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-mint-bright">What analysis would see</div>
          <p className="mt-1.5 font-mono text-xs leading-relaxed text-paper">{output}</p>
        </div>
      )}

      <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] text-paper/45">
        <MousePointer2 className="h-3 w-3" /> Move cursor around this section for the mint trail · Click for a burst.
      </p>
    </div>
  );
}
