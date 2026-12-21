"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SEVERITY_COLORS } from "@/lib/categories";
import type { CategoryBreakdownItem, CategoryKey } from "@/lib/types";

export default function CategoryChart({
  data,
  mode,
  hoveredCategory,
  selectedCategory,
  onHoverCategory,
  onSelectCategory,
}: {
  data: CategoryBreakdownItem[];
  mode: "points" | "remainingPoints";
  hoveredCategory: CategoryKey | null;
  selectedCategory: CategoryKey | "all";
  onHoverCategory: (cat: CategoryKey | null) => void;
  onSelectCategory: (cat: CategoryKey) => void;
}) {
  const top = data.slice(0, 7);
  const activeDataKey = mode;

  const resolveCat = (arg: unknown): CategoryKey | null => {
    const obj = arg as { category?: CategoryKey; payload?: { category?: CategoryKey } } | null;
    return obj?.category ?? obj?.payload?.category ?? null;
  };

  return (
    <div className="w-full min-w-0">
      <div className="h-[212px] w-full select-none" onMouseLeave={() => onHoverCategory(null)}>
        {top.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top} layout="vertical" margin={{ top: 2, right: 28, bottom: 0, left: 0 }} barCategoryGap="26%">
              <XAxis type="number" hide domain={[0, "dataMax + 6"]} />
              <YAxis
                type="category"
                dataKey="label"
                width={92}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#121D1F", fontFamily: "var(--font-plex), monospace" }}
              />
              <Tooltip
                cursor={{ fill: "rgba(18,29,31,0.06)" }}
                contentStyle={{
                  background: "#121D1F",
                  color: "#F3EDE2",
                  border: "1px solid #354D50",
                  borderRadius: 0,
                  fontSize: 12,
                  fontFamily: "monospace",
                }}
                labelStyle={{ color: "#F3EDE2" }}
                itemStyle={{ color: "#A2F2C4" }}
                labelFormatter={(_, payload) => {
                  const item = (payload?.[0] as unknown as { payload?: CategoryBreakdownItem })?.payload;
                  return item ? `${item.label} · ${item.count} flagged` : "";
                }}
                formatter={(value) => [
                  `${value} risk pts`,
                  mode === "points" ? "As written" : "After your redlines",
                ]}
              />
              <Bar
                dataKey={activeDataKey}
                barSize={16}
                isAnimationActive
                animationDuration={450}
                cursor="pointer"
                onMouseOver={(arg: unknown) => onHoverCategory(resolveCat(arg))}
                onMouseOut={() => onHoverCategory(null)}
                onClick={(arg: unknown) => {
                  const cat = resolveCat(arg);
                  if (cat) onSelectCategory(cat);
                }}
              >
                {top.map((entry) => {
                  const isDim =
                    (hoveredCategory && hoveredCategory !== entry.category) ||
                    (selectedCategory !== "all" && selectedCategory !== entry.category && !hoveredCategory);
                  return (
                    <Cell
                      key={entry.category}
                      fill={mode === "remainingPoints" ? "#7ECFA0" : SEVERITY_COLORS[entry.topSeverity]}
                      fillOpacity={isDim ? 0.22 : 1}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center font-mono text-xs text-ink-muted">
            No risk categories flagged on this document.
          </div>
        )}
      </div>

      {/* Interactive category chips — guaranteed cross-highlighting */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {top.map((c) => {
          const active = hoveredCategory === c.category || selectedCategory === c.category;
          return (
            <button
              key={c.category}
              type="button"
              onMouseEnter={() => onHoverCategory(c.category)}
              onMouseLeave={() => onHoverCategory(null)}
              onClick={() => onSelectCategory(c.category)}
              className={`border px-2 py-1 font-mono text-[10px] transition-all ${
                active
                  ? "border-ink bg-mint-wash font-semibold text-ink shadow-[2px_2px_0_#121D1F]"
                  : "border-ink/20 bg-paper text-ink/80 hover:border-ink"
              }`}
            >
              {c.label} <span className="text-ink-muted">({mode === "points" ? c.points : c.remainingPoints})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
