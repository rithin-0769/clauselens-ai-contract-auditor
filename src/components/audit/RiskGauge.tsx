import { riskLabelFor } from "@/lib/categories";

function pointOnArc(f: number, r = 74, cx = 100, cy = 96) {
  const deg = 180 - f * 180;
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arcPath(fStart: number, fEnd: number) {
  const s = pointOnArc(fStart);
  const e = pointOnArc(fEnd);
  const span = Math.max(0.001, Math.min(1, fEnd - fStart));
  const large = span > 0.5 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A 74 74 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

const BAND_COLORS = ["#7ECFA0", "#7EC6D1", "#E8A41C", "#F26B4F"];

export default function RiskGauge({
  score,
}: {
  score: number;
  compact?: boolean;
}) {
  const band = riskLabelFor(score);
  const color =
    band.tone === "cleared"
      ? BAND_COLORS[0]
      : band.tone === "low"
        ? BAND_COLORS[1]
        : band.tone === "medium"
          ? BAND_COLORS[2]
          : BAND_COLORS[3];

  return (
    <div className="flex flex-col items-center text-center">
      <div className="w-full max-w-[205px]">
        <svg viewBox="0 0 200 108" className="w-full overflow-visible" aria-hidden="true">
          <path d={arcPath(0, 0.2)} stroke={BAND_COLORS[0]} strokeWidth="11" fill="none" opacity="0.35" />
          <path d={arcPath(0.2, 0.4)} stroke={BAND_COLORS[1]} strokeWidth="11" fill="none" opacity="0.35" />
          <path d={arcPath(0.4, 0.65)} stroke={BAND_COLORS[2]} strokeWidth="11" fill="none" opacity="0.35" />
          <path d={arcPath(0.65, 1)} stroke={BAND_COLORS[3]} strokeWidth="11" fill="none" opacity="0.35" />

          {score > 0 && (
            <path d={arcPath(0, score / 100)} stroke={color} strokeWidth="11" fill="none" style={{ transition: "all 600ms ease" }} />
          )}

          <g
            style={{
              transform: `rotate(${-90 + (Math.min(100, Math.max(0, score)) / 100) * 180}deg)`,
              transformOrigin: "100px 96px",
              transition: "transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          >
            <line x1="100" y1="96" x2="148" y2="96" stroke="#121D1F" strokeWidth="2.5" />
          </g>
          <circle cx="100" cy="96" r="5" fill="#121D1F" />
          <text x="16" y="104" fontSize="9" fill="#556360" fontFamily="monospace">0</text>
          <text x="170" y="104" fontSize="9" fill="#556360" fontFamily="monospace">100</text>
        </svg>
      </div>

      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="text-5xl font-bold leading-none tracking-[-0.06em] text-ink">{score}</span>
        <span className="font-mono text-xs text-ink-muted">/100</span>
      </div>
      <div className="mt-1.5 flex items-center justify-center gap-1.5 px-1">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-xs font-semibold leading-tight text-ink">{band.label}</span>
      </div>
    </div>
  );
}
