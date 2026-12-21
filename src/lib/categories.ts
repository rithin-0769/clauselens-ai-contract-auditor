import type { CategoryKey, DocType, Severity } from "./types";

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  shortLabel: string;
  weight: number;
  blurb: string;
}

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  auto_renewal: {
    key: "auto_renewal",
    label: "Auto-Renewal",
    shortLabel: "Auto-Renew",
    weight: 11,
    blurb: "Silently rolling terms, renewal traps, and narrow cancellation windows.",
  },
  notice_period: {
    key: "notice_period",
    label: "Notice Period",
    shortLabel: "Notice",
    weight: 9,
    blurb: "How much warning you must give — and whether it matches what they owe you.",
  },
  penalty_fees: {
    key: "penalty_fees",
    label: "Penalty Fees",
    shortLabel: "Penalties",
    weight: 12,
    blurb: "Early-exit penalties, stacked late fees, holdover surcharges, and liquidated damages.",
  },
  ip_assignment: {
    key: "ip_assignment",
    label: "IP Assignment",
    shortLabel: "IP Rights",
    weight: 14,
    blurb: "Who owns your code, side projects, portfolio work, and inventions.",
  },
  non_compete: {
    key: "non_compete",
    label: "Non-Compete",
    shortLabel: "Non-Compete",
    weight: 13,
    blurb: "Restrictions on where you can work, freelance, or intern next.",
  },
  liability: {
    key: "liability",
    label: "Liability & Indemnity",
    shortLabel: "Liability",
    weight: 11,
    blurb: "Who pays when something breaks, leaks, or someone gets hurt.",
  },
  deposits: {
    key: "deposits",
    label: "Deposits & Move-In Fees",
    shortLabel: "Deposits",
    weight: 10,
    blurb: "Security deposits, non-refundable fees, and deduction rules.",
  },
  unilateral: {
    key: "unilateral",
    label: "Unilateral Changes",
    shortLabel: "Changes",
    weight: 11,
    blurb: "One-sided power to rewrite fees, rules, duties, or benefits mid-term.",
  },
  privacy_entry: {
    key: "privacy_entry",
    label: "Privacy & Access",
    shortLabel: "Privacy",
    weight: 9,
    blurb: "Home entry without notice, device monitoring, or personal-data harvesting.",
  },
  compensation: {
    key: "compensation",
    label: "Pay, Bonus & Clawbacks",
    shortLabel: "Clawbacks",
    weight: 13,
    blurb: "Discretionary pay, stipend cuts, and bonus or relocation payback traps.",
  },
  work_hours: {
    key: "work_hours",
    label: "Hours, Overtime & Probation",
    shortLabel: "Hours",
    weight: 11,
    blurb: "Unpaid overtime expectations, open-ended hours, and weak probation protections.",
  },
  rights_waiver: {
    key: "rights_waiver",
    label: "Arbitration & Waivers",
    shortLabel: "Waivers",
    weight: 12,
    blurb: "Signing away court access, jury trial, class actions, or statutory rights.",
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);
export const CATEGORY_KEYS = CATEGORY_LIST.map((c) => c.key) as CategoryKey[];

export function isCategoryKey(value: unknown): value is CategoryKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(CATEGORIES, value);
}

/** Fixed points by category weight and severity. 100% deterministic. */
export function pointsFor(category: CategoryKey, severity: Severity): number {
  const w = CATEGORIES[category].weight;
  if (severity === "high") return w;
  if (severity === "medium") return Math.round(w * 0.6);
  return Math.max(2, Math.round(w * 0.25));
}

export const SEVERITY_COLORS: Record<Severity | "cleared", string> = {
  high: "#F26B4F",
  medium: "#E8A41C",
  low: "#7EC6D1",
  cleared: "#7ECFA0",
};

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  lease: "Rental Lease",
  offer: "Job / Internship Offer",
  freelance: "Freelance Agreement",
  terms: "Software / Terms",
};

export function riskLabelFor(score: number): { label: string; tone: Severity | "cleared" } {
  if (score >= 65) return { label: "Elevated — redline before you sign", tone: "high" };
  if (score >= 40) return { label: "Heavy — negotiate the big levers", tone: "medium" };
  if (score >= 20) return { label: "Manageable — clarify a few clauses", tone: "low" };
  return { label: "Low friction — close to market standard", tone: "cleared" };
}
