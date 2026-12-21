export type DocType = "lease" | "offer" | "freelance" | "terms";

export type Severity = "low" | "medium" | "high";

export type CategoryKey =
  | "auto_renewal"
  | "notice_period"
  | "penalty_fees"
  | "ip_assignment"
  | "non_compete"
  | "liability"
  | "deposits"
  | "unilateral"
  | "privacy_entry"
  | "compensation"
  | "work_hours"
  | "rights_waiver";

/** Strict per-clause JSON contract + studio metadata */
export interface AuditClause {
  category: CategoryKey;
  severity: Severity;
  exact_quote: string;
  plain_english: string;
  suggested_counter_edit: string;
  // Studio metadata (deterministically derived or carried from source chunk)
  id: string;
  category_label: string;
  page: number;
  section: string;
  points: number;
  why_it_matters: string;
}

export interface CategoryBreakdownItem {
  category: CategoryKey;
  label: string;
  points: number;
  remainingPoints: number;
  count: number;
  topSeverity: Severity;
}

export interface PiiSummary {
  total: number;
  emails: number;
  phones: number;
  names: number;
  addresses: number;
  ids: number;
}

export interface AuditReport {
  slug?: string;
  title: string;
  docType: DocType;
  docTypeLabel: string;
  fileName: string;
  riskScore: number;
  riskLabel: string;
  summary: string;
  pageCount: number;
  wordCount: number;
  pages: string[];
  clauses: AuditClause[];
  counts: { high: number; medium: number; low: number };
  pii: PiiSummary;
  categoryBreakdown: CategoryBreakdownItem[];
  engine: string;
  usedLLM: boolean;
  isSample?: boolean;
  createdAt?: string;
}

export interface Chunk {
  text: string;
  page: number;
  section: string;
  index: number;
}
