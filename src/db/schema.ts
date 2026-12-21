import { pgTable, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const auditReports = pgTable("audit_reports", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  docType: text("doc_type").notNull(),
  fileName: text("file_name").notNull().default("Shared contract"),
  riskScore: integer("risk_score").notNull(),
  summary: text("summary").notNull().default(""),
  counts: jsonb("counts").notNull(),
  piiMaskedTotal: integer("pii_masked_total").notNull().default(0),
  engine: text("engine").notNull().default("ClauseLens"),
  // Stores redacted clause findings + working summary only — never raw PDFs or unmasked PII.
  reportData: jsonb("report_data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
