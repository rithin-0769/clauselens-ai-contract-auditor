"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Braces,
  Check,
  Copy,
  Crosshair,
  Eye,
  FileText,
  FileUp,
  Highlighter,
  Mail,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/brand";
import RiskGauge from "./RiskGauge";
import CategoryChart from "./CategoryChart";
import NegotiationModal from "./NegotiationModal";
import { SchemaModal, ShareModal, UploadModal } from "./StudioModals";
import { readPersistedReport } from "@/components/intake/DocumentIntake";
import { computeRiskScore } from "@/lib/scoring";
import { computeWordDiff } from "@/lib/diff";
import { getPageSpans } from "@/lib/highlights";
import { CATEGORY_LIST, SEVERITY_COLORS, isCategoryKey, riskLabelFor } from "@/lib/categories";
import type { AuditClause, AuditReport, CategoryKey, Severity } from "@/lib/types";

type SeverityFilter = "all" | Severity | "cleared";
type ModalKind = "negotiate" | "upload" | "share" | "schema" | null;

export default function AuditStudio({
  initialReport,
  initialSeverity = "all",
  initialCategory,
  initialClearedAll = false,
  loadPersisted = false,
}: {
  initialReport: AuditReport;
  initialSeverity?: SeverityFilter;
  initialCategory?: string;
  initialClearedAll?: boolean;
  loadPersisted?: boolean;
}) {
  const [report, setReport] = useState<AuditReport>(initialReport);
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialSeverity !== "all" && initialSeverity !== "cleared") {
      const match = initialReport.clauses.find((c) => c.severity === initialSeverity);
      if (match) return match.id;
    }
    return initialReport.clauses.find((c) => c.severity === "high")?.id ?? initialReport.clauses[0]?.id ?? "";
  });
  const [clearedIds, setClearedIds] = useState<string[]>(
    initialClearedAll ? initialReport.clauses.map((c) => c.id) : [],
  );
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>(initialSeverity);
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey | "all">(
    initialCategory && isCategoryKey(initialCategory) ? initialCategory : "all",
  );
  const [search, setSearch] = useState("");
  const [hoveredCategory, setHoveredCategory] = useState<CategoryKey | null>(null);
  const [hoveredClauseId, setHoveredClauseId] = useState<string | null>(null);
  const [showHighlights, setShowHighlights] = useState(true);
  const [comparisonMode, setComparisonMode] = useState<"side" | "diff">("side");
  const [chartMode, setChartMode] = useState<"points" | "remainingPoints">("points");
  const [customEdits, setCustomEdits] = useState<Record<string, string>>({});
  const [editingCounter, setEditingCounter] = useState(false);
  const [piiOpen, setPiiOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCounterId, setCopiedCounterId] = useState<string | null>(null);

  const docScrollRef = useRef<HTMLDivElement>(null);
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const markRefs = useRef<Record<string, HTMLElement | null>>({});
  const workspaceRef = useRef<HTMLDivElement>(null);
  const lastInitialRef = useRef<AuditReport>(initialReport);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const resetForReport = useCallback((next: AuditReport, clearedAll = false) => {
    setReport(next);
    setSelectedId(next.clauses.find((c) => c.severity === "high")?.id ?? next.clauses[0]?.id ?? "");
    setClearedIds(clearedAll ? next.clauses.map((c) => c.id) : []);
    setSeverityFilter("all");
    setCategoryFilter("all");
    setSearch("");
    setHoveredCategory(null);
    setCustomEdits({});
    setEditingCounter(false);
    setChartMode("points");
  }, []);

  useEffect(() => {
    if (lastInitialRef.current !== initialReport) {
      lastInitialRef.current = initialReport;
      resetForReport(initialReport, initialClearedAll);
    }
  }, [initialReport, initialClearedAll, resetForReport]);

  // Load client-persisted upload coming from home intake (?loaded=1)
  useEffect(() => {
    if (!loadPersisted) return;
    const persisted = readPersistedReport();
    if (!persisted) return;
    const timer = setTimeout(() => {
      resetForReport(persisted, false);
      showToast(`Loaded ${persisted.fileName} — ${persisted.pii.total} identifiers masked`);
      window.history.replaceState(null, "", "/audit");
    }, 0);
    return () => clearTimeout(timer);
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedClause = useMemo(
    () => report.clauses.find((c) => c.id === selectedId) ?? report.clauses[0] ?? null,
    [report, selectedId],
  );

  const projectedScore = useMemo(() => computeRiskScore(report.clauses, clearedIds), [report, clearedIds]);
  const projectedLabel = riskLabelFor(projectedScore).label;

  const presentCategories = useMemo(() => {
    const present = new Set(report.clauses.map((c) => c.category));
    return CATEGORY_LIST.filter((c) => present.has(c.key));
  }, [report]);

  const filteredClauses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return report.clauses.filter((c) => {
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      if (severityFilter === "cleared" && !clearedIds.includes(c.id)) return false;
      if (severityFilter !== "all" && severityFilter !== "cleared" && c.severity !== severityFilter) return false;
      if (q) {
        const hay = `${c.category_label} ${c.section} ${c.exact_quote} ${c.plain_english} ${c.suggested_counter_edit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report, categoryFilter, severityFilter, clearedIds, search]);

  const clausesByPage = useMemo(() => {
    const map = new Map<number, AuditClause[]>();
    for (const c of report.clauses) {
      const arr = map.get(c.page) ?? [];
      arr.push(c);
      map.set(c.page, arr);
    }
    return map;
  }, [report]);

  const pageSpans = useMemo(() => {
    return report.pages.map((text, idx) => getPageSpans(text, clausesByPage.get(idx + 1) ?? []));
  }, [report.pages, clausesByPage]);

  const activeCounterText = selectedClause ? customEdits[selectedClause.id] ?? selectedClause.suggested_counter_edit : "";
  const counterDiff = useMemo(() => {
    if (!selectedClause) return [];
    return computeWordDiff(
      selectedClause.exact_quote.replace(/\s+/g, " ").trim(),
      activeCounterText.replace(/\s+/g, " ").trim(),
    );
  }, [selectedClause, activeCounterText]);

  const effectiveReportForEmail = useMemo(
    () => ({
      ...report,
      clauses: report.clauses.map((c) =>
        customEdits[c.id] ? { ...c, suggested_counter_edit: customEdits[c.id] } : c,
      ),
    }),
    [report, customEdits],
  );

  function scrollContainerToElement(container: HTMLElement, target: HTMLElement) {
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const top = tRect.top - cRect.top + container.scrollTop - container.clientHeight / 2 + tRect.height / 2;
    container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function handleSelectClause(id: string, scrollDoc: boolean) {
    setSelectedId(id);
    setEditingCounter(false);
    detailScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (scrollDoc) {
      requestAnimationFrame(() => {
        const mark = markRefs.current[id];
        const container = docScrollRef.current;
        if (mark && container) scrollContainerToElement(container, mark);
      });
    }
  }

  function jumpToPage(pageNum: number) {
    const container = docScrollRef.current;
    if (!container) return;
    const el = container.querySelector(`[data-page-box="${pageNum}"]`) as HTMLElement | null;
    if (el) {
      const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 10;
      container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  function handleSelectCategory(cat: CategoryKey) {
    if (categoryFilter === cat) {
      setCategoryFilter("all");
      return;
    }
    setCategoryFilter(cat);
    const first = report.clauses.find((c) => c.category === cat);
    if (first) handleSelectClause(first.id, true);
  }

  function toggleRedline(clauseId: string) {
    setClearedIds((prev) => {
      if (prev.includes(clauseId)) return prev.filter((x) => x !== clauseId);
      return [...prev, clauseId];
    });
  }

  function applyAllRedlines() {
    const allIds = report.clauses.map((c) => c.id);
    setClearedIds(allIds);
    setChartMode("remainingPoints");
    showToast("All counter-edits applied to your draft — highlights turned mint.");
  }

  function resetRedlines() {
    setClearedIds([]);
    setChartMode("points");
  }

  const reportBreakdownWithCleared = useMemo(() => {
    return report.categoryBreakdown.map((item) => {
      const remaining = report.clauses
        .filter((c) => c.category === item.category && !clearedIds.includes(c.id))
        .reduce((s, c) => s + c.points, 0);
      return { ...item, remainingPoints: remaining };
    });
  }, [report, clearedIds]);

  const hasActiveFilters = categoryFilter !== "all" || severityFilter !== "all" || search.trim().length > 0;

  function clearFilters() {
    setCategoryFilter("all");
    setSeverityFilter("all");
    setSearch("");
  }

  return (
    <div className="min-h-screen bg-paper paper-texture text-ink">
      <SiteHeader variant="ink" active="audit" />

      {/* Document bar */}
      <div className="no-print border-b border-ink/20 bg-paper">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="flex items-center gap-2 border border-ink/25 bg-paper-bright px-2.5 py-1.5 font-mono text-xs">
              <FileText className="h-3.5 w-3.5 text-coral-deep" />
              <span className="max-w-[230px] truncate font-semibold">{report.fileName}</span>
            </div>
            <span className="bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-paper-bright">
              {report.docTypeLabel}
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              {report.pageCount} pages · {report.wordCount.toLocaleString()} words
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* PII badge */}
            <div className="relative">
              <button
                onClick={() => setPiiOpen((o) => !o)}
                className="flex items-center gap-1.5 border border-emerald-700/40 bg-mint-wash px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-950 hover:bg-mint/40"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {report.pii.total} identifiers masked
              </button>
              {piiOpen && (
                <div className="absolute right-0 z-40 mt-2 w-72 border-2 border-ink bg-paper-bright p-4 shadow-[5px_5px_0_#121D1F]">
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase">
                    <span>PII replaced before analysis</span>
                    <button onClick={() => setPiiOpen(false)}><X className="h-3.5 w-3.5" /></button>
                  </div>
                  <ul className="mt-3 space-y-1.5 font-mono text-xs">
                    <li className="flex justify-between"><span>Personal names</span><strong>{report.pii.names}</strong></li>
                    <li className="flex justify-between"><span>Email addresses</span><strong>{report.pii.emails}</strong></li>
                    <li className="flex justify-between"><span>Phone numbers</span><strong>{report.pii.phones}</strong></li>
                    <li className="flex justify-between"><span>Street addresses</span><strong>{report.pii.addresses}</strong></li>
                    <li className="flex justify-between"><span>Gov&apos;t ID numbers</span><strong>{report.pii.ids}</strong></li>
                  </ul>
                  <p className="mt-3 border-t border-ink/15 pt-2.5 text-[11px] leading-relaxed text-ink-muted">
                    Shown on the page as <code className="font-mono text-ink">[NAME_1]</code>, <code className="font-mono text-ink">[EMAIL_1]</code> tokens. Raw PDF files are never uploaded.
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setModal("upload")}
              className="btn-lift flex items-center gap-1.5 border border-ink bg-ink px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-paper-bright"
            >
              <FileUp className="h-3.5 w-3.5" /> Upload / Paste
            </button>
          </div>
        </div>

        {/* Demo quick switcher */}
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-2 px-4 pb-3 sm:px-6">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">Switch demo:</span>
          {[
            { key: "lease", label: "Lease (68)", href: "/audit?demo=lease", active: report.title.startsWith("Maple Court") && report.riskScore === 68 },
            { key: "offer", label: "Internship offer (93)", href: "/audit?demo=offer", active: report.title.startsWith("Kestrel") },
            { key: "meridian", label: "Clean offer (14)", href: "/audit?demo=meridian", active: report.title.startsWith("Meridian") },
          ].map((s) => (
            <Link
              key={s.key}
              href={s.href}
              className={`border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                s.active ? "border-ink bg-paper-deep font-semibold text-ink" : "border-ink/25 bg-paper-bright text-ink/80 hover:border-ink"
              }`}
            >
              {s.label}
            </Link>
          ))}
          <span className="ml-auto hidden items-center gap-1.5 font-mono text-[10px] text-ink-muted sm:flex">
            <Sparkles className="h-3 w-3 text-coral-deep" /> Click any highlight on the page ↔ see its counter-edit
          </span>
        </div>
      </div>

      {/* Summary Dashboard */}
      <div className="no-print mx-auto max-w-[1500px] px-4 pt-5 sm:px-6">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Score gauge card */}
          <div className="border-2 border-ink bg-paper-bright p-5 xl:col-span-3">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              <span>As-written Risk Score</span>
              <span className="text-ink">0–100</span>
            </div>
            <div className="mt-1">
              <RiskGauge score={report.riskScore} />
            </div>

            <div className="mt-3 border-t border-ink/20 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">If your redlines land:</span>
                <span className={`font-mono text-lg font-bold ${projectedScore < report.riskScore ? "text-emerald-700" : "text-ink-muted"}`}>
                  {projectedScore !== report.riskScore && (
                    <span className="mr-1.5 text-xs font-normal text-ink-muted line-through">{report.riskScore}</span>
                  )}
                  {projectedScore}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{projectedLabel}</p>
              <div className="mt-2 h-1.5 w-full bg-paper-deep overflow-hidden">
                <div
                  className="h-full bg-mint transition-all duration-500"
                  style={{ width: `${(clearedIds.length / Math.max(1, report.clauses.length)) * 100}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  onClick={applyAllRedlines}
                  disabled={clearedIds.length === report.clauses.length || report.clauses.length === 0}
                  className="border border-emerald-800/40 bg-mint px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-ink disabled:opacity-40"
                >
                  Apply all edits
                </button>
                {clearedIds.length > 0 && (
                  <button onClick={resetRedlines} className="flex items-center gap-1 font-mono text-[10px] text-ink-muted hover:text-ink">
                    <RotateCcw className="h-3 w-3" /> Reset ({clearedIds.length})
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Category chart card */}
          <div className="border-2 border-ink bg-paper-bright p-5 xl:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-coral-deep">
                  Risk profile by category
                </div>
                <p className="text-xs text-ink-muted">Hover a bar to cross-highlight its exact quotes in the document.</p>
              </div>
              <div className="flex border border-ink font-mono text-[10px]">
                <button
                  onClick={() => setChartMode("points")}
                  className={`px-2.5 py-1.5 ${chartMode === "points" ? "bg-ink text-paper-bright" : "bg-paper text-ink"}`}
                >
                  As written
                </button>
                <button
                  onClick={() => setChartMode("remainingPoints")}
                  className={`px-2.5 py-1.5 ${chartMode === "remainingPoints" ? "bg-emerald-800 text-paper-bright" : "bg-mint-wash text-ink"}`}
                >
                  After redlines ({projectedScore})
                </button>
              </div>
            </div>

            <div className="mt-2">
              <CategoryChart
                data={reportBreakdownWithCleared}
                mode={chartMode}
                hoveredCategory={hoveredCategory}
                selectedCategory={categoryFilter}
                onHoverCategory={setHoveredCategory}
                onSelectCategory={handleSelectCategory}
              />
            </div>
          </div>

          {/* Action stack */}
          <div className="border-2 border-ink bg-ink p-5 text-paper xl:col-span-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-mint-bright">Negotiation toolkit</div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <button
                onClick={() => {
                  setSeverityFilter(severityFilter === "high" ? "all" : "high");
                  workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`border px-2 py-2 ${severityFilter === "high" ? "border-coral bg-coral/20" : "border-paper/15 bg-paper/[0.04] hover:border-coral"}`}
              >
                <div className="font-mono text-2xl font-bold text-coral">{report.counts.high}</div>
                <div className="font-mono text-[9px] uppercase text-paper/65">High</div>
              </button>
              <button
                onClick={() => {
                  setSeverityFilter(severityFilter === "medium" ? "all" : "medium");
                  workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`border px-2 py-2 ${severityFilter === "medium" ? "border-amber-cl bg-amber-cl/20" : "border-paper/15 bg-paper/[0.04] hover:border-amber-cl"}`}
              >
                <div className="font-mono text-2xl font-bold text-amber-cl">{report.counts.medium}</div>
                <div className="font-mono text-[9px] uppercase text-paper/65">Medium</div>
              </button>
              <button
                onClick={() => {
                  setSeverityFilter(severityFilter === "low" ? "all" : "low");
                  workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`border px-2 py-2 ${severityFilter === "low" ? "border-cyan-cl bg-cyan-cl/20" : "border-paper/15 bg-paper/[0.04] hover:border-cyan-cl"}`}
              >
                <div className="font-mono text-2xl font-bold text-cyan-cl">{report.counts.low}</div>
                <div className="font-mono text-[9px] uppercase text-paper/65">Low</div>
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <button
                onClick={() => setModal("negotiate")}
                className="flex w-full items-center justify-between border border-coral bg-coral px-3.5 py-2.5 font-mono text-xs font-semibold uppercase text-ink transition-colors hover:bg-mint-bright hover:border-mint-bright"
              >
                <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> Negotiation email</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setModal("share")}
                className="flex w-full items-center justify-between border border-paper/30 bg-paper/[0.04] px-3.5 py-2 font-mono text-xs text-paper hover:border-mint-bright hover:text-mint-bright"
              >
                <span className="flex items-center gap-2"><Share2 className="h-3.5 w-3.5" /> Share read-only report</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setModal("schema")}
                className="flex w-full items-center justify-between px-3.5 py-1.5 font-mono text-[11px] text-paper/70 hover:text-mint-bright"
              >
                <span className="flex items-center gap-2"><Braces className="h-3.5 w-3.5" /> JSON schema &amp; prompt</span>
                <span>↗</span>
              </button>
            </div>

            <p className="mt-3 border-t border-paper/15 pt-2.5 font-mono text-[9.5px] leading-relaxed text-paper/45">
              {report.engine} · LLM {report.usedLLM ? "assisted" : "optional (rules active)"}
            </p>
          </div>
        </div>
      </div>

      {/* Split Workspace */}
      <div ref={workspaceRef} className="mx-auto max-w-[1500px] scroll-mt-3 px-4 pb-10 pt-6 sm:px-6">
        {/* Filter toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-2 border-b-0 border-ink bg-paper-deep px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All", report.clauses.length, "#121D1F"],
                ["high", "High", report.counts.high, SEVERITY_COLORS.high],
                ["medium", "Medium", report.counts.medium, SEVERITY_COLORS.medium],
                ["low", "Low", report.counts.low, SEVERITY_COLORS.low],
                ["cleared", "Redlined", clearedIds.length, SEVERITY_COLORS.cleared],
              ] as [SeverityFilter, string, number, string][]
            ).map(([val, label, count, color]) => (
              <button
                key={val}
                onClick={() => setSeverityFilter(val)}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                  severityFilter === val ? "border-ink bg-ink text-paper-bright" : "border-ink/25 bg-paper-bright text-ink hover:border-ink"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                {label} <span className="opacity-65">({count})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value === "all" ? "all" : (e.target.value as CategoryKey))}
              className="border border-ink/35 bg-paper-bright px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-ink"
              aria-label="Filter by category"
            >
              <option value="all">All categories ({report.clauses.length})</option>
              {presentCategories.map((cat) => {
                const count = report.clauses.filter((c) => c.category === cat.key).length;
                return (
                  <option key={cat.key} value={cat.key}>
                    {cat.label} ({count})
                  </option>
                );
              })}
            </select>

            <div className="flex items-center border border-ink/35 bg-paper-bright px-2 py-1.5 focus-within:border-ink">
              <Search className="h-3.5 w-3.5 text-ink-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search quotes…"
                className="ml-1.5 w-32 bg-transparent text-xs outline-none sm:w-40"
              />
            </div>

            <button
              onClick={() => setShowHighlights((v) => !v)}
              className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] ${showHighlights ? "border-ink bg-paper-bright" : "border-ink/25 bg-paper text-ink-muted"}`}
            >
              {showHighlights ? <Highlighter className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showHighlights ? "Highlights on" : "Clean view"}
            </button>
          </div>
        </div>

        {/* Two panes */}
        <div className="grid grid-cols-1 border-2 border-ink bg-paper-bright shadow-[6px_6px_0_rgba(18,29,31,0.14)] lg:grid-cols-2 lg:h-[calc(100vh-160px)] lg:min-h-[740px]">
          {/* LEFT: Original document */}
          <div className="flex min-h-0 flex-col border-b-2 border-ink bg-desk lg:border-b-0 lg:border-r-2">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-ink/30 bg-paper-bright px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">Document clauses</span>
                <span className="hidden bg-mint-wash px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-950 sm:inline">
                  PII-masked working copy
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
                {report.pages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => jumpToPage(i + 1)}
                    className="border border-ink/20 bg-paper px-1.5 py-0.5 text-ink hover:border-ink hover:bg-paper-deep"
                  >
                    Pg {i + 1}
                  </button>
                ))}
              </div>
            </div>

            <div ref={docScrollRef} className="pane-scroll h-[540px] flex-1 overflow-y-auto px-3 py-5 sm:px-6 lg:h-auto">
              {report.pages.map((pageText, pIdx) => {
                const spans = pageSpans[pIdx] ?? [];
                const nodes: React.ReactNode[] = [];
                let cursor = 0;
                spans.forEach((span, sIdx) => {
                  if (span.start > cursor) {
                    nodes.push(<span key={`t-${sIdx}`}>{pageText.slice(cursor, span.start)}</span>);
                  }
                  const c = span.clause;
                  const isCleared = clearedIds.includes(c.id);
                  const isSelected = selectedId === c.id;
                  const isHover = hoveredClauseId === c.id || (hoveredCategory && hoveredCategory === c.category);

                  // Dimming logic for filters / cross-highlight
                  const dimByHover = hoveredCategory !== null && hoveredCategory !== c.category;
                  const dimByFilter =
                    (categoryFilter !== "all" && categoryFilter !== c.category) ||
                    (severityFilter !== "all" && severityFilter !== "cleared" && severityFilter !== c.severity) ||
                    (severityFilter === "cleared" && !isCleared);

                  const cls = [
                    "doc-hl",
                    isCleared ? "hl-cleared" : c.severity === "high" ? "hl-high" : c.severity === "medium" ? "hl-medium" : "hl-low",
                    isSelected ? "hl-selected" : "",
                    (dimByHover || dimByFilter) && !isSelected && !isHover ? "hl-dim" : "",
                    isHover ? "hl-cross" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  if (!showHighlights) {
                    nodes.push(<span key={`p-${sIdx}`}>{pageText.slice(span.start, span.end)}</span>);
                  } else {
                    nodes.push(
                      <mark
                        key={`m-${c.id}-${sIdx}`}
                        id={`hl-${c.id}`}
                        ref={(el) => {
                          markRefs.current[c.id] = el;
                        }}
                        className={cls}
                        title={`${c.category_label} · ${c.severity.toUpperCase()} — click for plain English & redline`}
                        onClick={() => {
                          handleSelectClause(c.id, false);
                          if (window.innerWidth < 1024) {
                            document.getElementById("breakdown-pane")?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }
                        }}
                        onMouseEnter={() => setHoveredClauseId(c.id)}
                        onMouseLeave={() => setHoveredClauseId(null)}
                      >
                        {pageText.slice(span.start, span.end)}
                        {isCleared && <span className="ml-0.5 font-mono text-[10px] font-bold text-emerald-800">✓</span>}
                      </mark>,
                    );
                  }
                  cursor = span.end;
                });
                if (cursor < pageText.length) nodes.push(<span key="tail">{pageText.slice(cursor)}</span>);

                return (
                  <article
                    key={pIdx}
                    data-page-box={pIdx + 1}
                    className="mx-auto mb-6 max-w-[760px] border border-ink/20 bg-paper-bright p-6 shadow-[0_4px_16px_rgba(18,29,31,0.12)] sm:p-10"
                  >
                    <div className="mb-5 flex items-center justify-between border-b border-ink/15 pb-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted">
                      <span>{report.fileName}</span>
                      <span>Page {pIdx + 1} of {report.pageCount}</span>
                    </div>
                    <div className="contract-text whitespace-pre-wrap">{nodes}</div>
                  </article>
                );
              })}
              <p className="pb-4 text-center font-mono text-[10px] uppercase tracking-widest text-ink-muted/70">
                — End of {report.fileName} —
              </p>
            </div>
          </div>

          {/* RIGHT: Plain-English breakdown & redline */}
          <div id="breakdown-pane" className="flex min-h-0 scroll-mt-4 flex-col bg-[#F7F3EA]">
            <div className="no-print flex items-center justify-between border-b border-ink/30 bg-paper-bright px-4 py-2.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                Plain-English breakdown &amp; redline
              </span>
              <span className="font-mono text-[10px] text-ink-muted">
                {filteredClauses.length} of {report.clauses.length} shown
              </span>
            </div>

            {report.clauses.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-lg font-bold">No aggressive patterns matched.</p>
                <p className="mt-2 text-sm text-ink-muted">
                  ClauseLens didn&apos;t find strong matches from its 30+ risk patterns in this text. Always review termination and money lines yourself.
                </p>
                <button onClick={() => setModal("upload")} className="mt-5 border border-ink bg-ink px-4 py-2 font-mono text-xs uppercase text-paper-bright">
                  Try another document
                </button>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col divide-y-2 divide-ink">
                {/* Selected detail */}
                <div ref={detailScrollRef} className="pane-scroll max-h-[720px] min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 lg:max-h-none">
                  {selectedClause && (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => {
                              handleSelectClause(selectedClause.id, true);
                            }}
                            className="flex items-center gap-1 border border-ink bg-paper px-2 py-1 font-mono text-[11px] font-semibold hover:bg-paper-deep"
                            title="Highlight in document on the left"
                          >
                            <Crosshair className="h-3 w-3" /> {selectedClause.section}
                          </button>
                          <span className="text-sm font-bold text-ink">{selectedClause.category_label}</span>
                          {clearedIds.includes(selectedClause.id) ? (
                            <span className="border border-emerald-800 bg-mint px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                              Redlined · {selectedClause.points} pts removed
                            </span>
                          ) : (
                            <span
                              className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink"
                              style={{ backgroundColor: SEVERITY_COLORS[selectedClause.severity] }}
                            >
                              {selectedClause.severity} · +{selectedClause.points} pts
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleSelectClause(selectedClause.id, true)}
                          className="flex items-center gap-1 font-mono text-[11px] text-coral-deep hover:underline"
                        >
                          <MapPin className="h-3 w-3" /> Jump to page {selectedClause.page}
                        </button>
                      </div>

                      {/* Plain English */}
                      <div className="mt-3 border border-ink bg-paper-bright p-4">
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-coral-deep">What this actually means</div>
                        <p className="mt-1.5 text-[16.5px] font-semibold leading-snug text-ink">{selectedClause.plain_english}</p>
                        <div className="mt-3 border-t border-ink/15 pt-2.5 text-xs leading-relaxed text-ink/80">
                          <span className="font-mono text-[10px] font-semibold uppercase text-ink-muted">Why it bites: </span>
                          {selectedClause.why_it_matters}
                        </div>
                      </div>

                      {/* Exact quote */}
                      <div
                        className="mt-3 border border-ink/20 bg-paper p-3"
                        style={{ borderLeft: `4px solid ${clearedIds.includes(selectedClause.id) ? SEVERITY_COLORS.cleared : SEVERITY_COLORS[selectedClause.severity]}` }}
                      >
                        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-ink-muted">
                          <span>Exact quote · verbatim on page {selectedClause.page}</span>
                          <span>{selectedClause.section}</span>
                        </div>
                        <p className="mt-1 font-mono text-[11.5px] leading-relaxed text-ink/90 whitespace-pre-line">
                          {selectedClause.exact_quote}
                        </p>
                      </div>

                      {/* Counter-edit lab */}
                      <div className="mt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
                            Suggested counter-edit
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="flex border border-ink font-mono text-[10px]">
                              <button
                                onClick={() => { setComparisonMode("side"); setEditingCounter(false); }}
                                className={`px-2 py-1 ${comparisonMode === "side" && !editingCounter ? "bg-ink text-paper-bright" : "bg-paper text-ink"}`}
                              >
                                Side-by-side
                              </button>
                              <button
                                onClick={() => { setComparisonMode("diff"); setEditingCounter(false); }}
                                className={`px-2 py-1 ${comparisonMode === "diff" && !editingCounter ? "bg-ink text-paper-bright" : "bg-paper text-ink"}`}
                              >
                                Redline diff
                              </button>
                            </div>
                            <button
                              onClick={() => setEditingCounter((e) => !e)}
                              className={`flex items-center gap-1 border px-2 py-1 font-mono text-[10px] ${editingCounter ? "border-ink bg-mint" : "border-ink/40 bg-paper text-ink"}`}
                            >
                              <Pencil className="h-3 w-3" /> {editingCounter ? "Done" : "Edit"}
                            </button>
                          </div>
                        </div>

                        {editingCounter ? (
                          <div className="mt-2">
                            <textarea
                              value={activeCounterText}
                              onChange={(e) =>
                                setCustomEdits((prev) => ({ ...prev, [selectedClause.id]: e.target.value }))
                              }
                              rows={5}
                              className="w-full border-2 border-ink bg-white p-3 text-xs leading-relaxed text-ink outline-none"
                            />
                            <p className="mt-1 font-mono text-[10px] text-ink-muted">Your edits are used in Copy and Negotiation Email.</p>
                          </div>
                        ) : comparisonMode === "side" ? (
                          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="border border-coral/50 bg-coral-wash/45 p-3">
                              <div className="font-mono text-[9.5px] font-semibold uppercase text-coral-deep">Their version</div>
                              <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-ink/90 whitespace-pre-line">
                                {selectedClause.exact_quote}
                              </p>
                            </div>
                            <div className="border border-emerald-800/45 bg-mint-wash p-3">
                              <div className="font-mono text-[9.5px] font-semibold uppercase text-emerald-950">
                                Your counter-offer {customEdits[selectedClause.id] ? "(edited)" : ""}
                              </div>
                              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink">{activeCounterText}</p>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2 border border-ink/30 bg-paper-bright p-4 text-[13px] leading-relaxed" style={{ fontFamily: "Georgia, serif" }}>
                            {counterDiff.map((part, i) =>
                              part.type === "del" ? (
                                <del key={i} className="bg-coral/25 text-[#8F2B15] decoration-coral-deep/60">{part.text}</del>
                              ) : part.type === "add" ? (
                                <ins key={i} className="bg-mint/45 text-[#0D3B22] no-underline" style={{ boxShadow: "inset 0 -2px 0 #47a66f" }}>
                                  {part.text}
                                </ins>
                              ) : (
                                <span key={i} className="text-ink/75">{part.text}</span>
                              ),
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => toggleRedline(selectedClause.id)}
                            className={`btn-lift flex items-center gap-1.5 border border-ink px-3 py-2 font-mono text-[11px] font-semibold uppercase ${
                              clearedIds.includes(selectedClause.id) ? "bg-paper-bright text-ink" : "bg-mint text-ink"
                            }`}
                          >
                            {clearedIds.includes(selectedClause.id) ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            {clearedIds.includes(selectedClause.id) ? "Undo redline" : "Apply to draft"}
                          </button>
                          <button
                            onClick={() => {
                              void navigator.clipboard.writeText(activeCounterText).then(() => {
                                setCopiedCounterId(selectedClause.id);
                                setTimeout(() => setCopiedCounterId(null), 1800);
                              });
                            }}
                            className="flex items-center gap-1.5 border border-ink/40 bg-paper-bright px-3 py-2 font-mono text-[11px] text-ink hover:border-ink"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedCounterId === selectedClause.id ? "Copied!" : "Copy counter-edit"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Queue */}
                <div className="no-print flex max-h-[360px] min-h-[220px] flex-1 flex-col overflow-hidden lg:max-h-none">
                  <div className="flex items-center justify-between border-b border-ink/20 bg-paper-deep px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    <span>Flagged clauses queue ({filteredClauses.length})</span>
                    {hasActiveFilters && (
                      <button onClick={clearFilters} className="text-coral-deep hover:underline">
                        Clear filters ×
                      </button>
                    )}
                  </div>
                  <div className="pane-scroll flex-1 overflow-y-auto p-2.5 space-y-2">
                    {filteredClauses.map((c) => {
                      const active = selectedClause?.id === c.id;
                      const isCleared = clearedIds.includes(c.id);
                      const isHovered = hoveredClauseId === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => handleSelectClause(c.id, true)}
                          onMouseEnter={() => setHoveredClauseId(c.id)}
                          onMouseLeave={() => setHoveredClauseId(null)}
                          className={`cursor-pointer border p-2.5 transition-all ${
                            active
                              ? "border-ink bg-paper-bright shadow-[3px_3px_0_#121D1F]"
                              : isHovered
                                ? "border-ink bg-mint-wash"
                                : "border-ink/15 bg-paper-bright/80 hover:border-ink/50"
                          }`}
                          style={{ borderLeft: `4px solid ${isCleared ? SEVERITY_COLORS.cleared : SEVERITY_COLORS[c.severity]}` }}
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                            <span className="font-semibold text-ink">
                              {c.section} · {c.category_label}
                            </span>
                            <span className="flex items-center gap-2 text-ink-muted">
                              {isCleared && <span className="font-bold text-emerald-800">MINT ✓</span>}
                              <span>p.{c.page}</span>
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-snug text-ink/85">{c.plain_english}</p>
                        </div>
                      );
                    })}
                    {filteredClauses.length === 0 && (
                      <div className="p-5 text-center text-xs text-ink-muted">
                        No clauses match these filters.{" "}
                        <button onClick={clearFilters} className="font-semibold text-ink underline">Reset</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Summary paragraph + disclaimer */}
        <div className="mt-5 flex flex-col justify-between gap-3 border border-ink/20 bg-paper-bright p-4 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p className="max-w-4xl leading-relaxed">
            <strong className="text-ink">Audit summary: </strong>{report.summary}
          </p>
          <span className="shrink-0 font-mono text-[10px] uppercase">Not legal advice</span>
        </div>
      </div>

      {/* Modals */}
      {modal === "negotiate" && (
        <NegotiationModal
          report={effectiveReportForEmail}
          clearedIds={clearedIds}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "upload" && (
        <UploadModal
          onClose={() => setModal(null)}
          onReport={(r) => {
            resetForReport(r, false);
            setModal(null);
            showToast(`Audited ${r.fileName} — Risk Score ${r.riskScore}, ${r.clauses.length} clauses flagged.`);
          }}
        />
      )}
      {modal === "share" && <ShareModal report={effectiveReportForEmail} onClose={() => setModal(null)} />}
      {modal === "schema" && <SchemaModal report={report} onClose={() => setModal(null)} />}

      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 z-[130] flex -translate-x-1/2 items-center gap-2.5 border-2 border-ink bg-mint px-4 py-3 text-xs font-semibold text-ink shadow-[4px_4px_0_#121D1F]">
          <Check className="h-4 w-4" />
          {toast}
          <button onClick={() => setToast(null)} className="ml-2"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </div>
  );
}

