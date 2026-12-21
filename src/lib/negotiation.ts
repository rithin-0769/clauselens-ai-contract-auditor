import type { AuditClause, AuditReport } from "./types";

export type EmailTone = "collaborative" | "firm" | "student";

export function buildNegotiationEmail(params: {
  report: Pick<AuditReport, "title" | "docType" | "docTypeLabel" | "riskScore" | "clauses" | "fileName">;
  selectedIds: string[];
  tone: EmailTone;
  benchmarkName?: string;
  benchmarkAdvantage?: string;
}): { subject: string; body: string } {
  const { report, selectedIds, tone, benchmarkName, benchmarkAdvantage } = params;
  const chosen = report.clauses
    .filter((c) => selectedIds.includes(c.id))
    .sort((a, b) => a.page - b.page || a.section.localeCompare(b.section));

  const greeting =
    report.docType === "lease"
      ? "Hi [Landlord Name],"
      : report.docType === "freelance"
        ? "Hi [Client Name],"
        : "Hi [Hiring Manager / Recruiter Name],";

  const subject =
    report.docType === "lease"
      ? "Questions and small requests on the lease before signing"
      : report.docType === "offer"
        ? "Enthusiastic about the offer — a few clauses I'd love to discuss"
        : `Quick edits to align before signing — ${report.title}`;

  const openings: Record<EmailTone, string[]> = {
    collaborative: [
      `Thank you so much for sending over ${report.docType === "lease" ? "the lease" : "the agreement"} — I'm genuinely excited about moving forward.`,
      "I read through the full text carefully (including the fine print), and there are a few standard clauses I'd love to align on so we're both protected and there's nothing surprising later.",
    ],
    firm: [
      `I've reviewed the agreement (${report.title}) in detail. I'm ready to sign once we align on ${chosen.length === 1 ? "the item below" : `the ${chosen.length} points below`}.`,
      "I've quoted the exact wording in each section and proposed concrete replacement language to keep things clean and mutual.",
    ],
    student: [
      `Thank you for the ${report.docType === "offer" ? "opportunity — I'm really excited about the team and the summer plan" : "lease — I love the apartment and I'm keen to lock in the dates"}.`,
      "This is a big commitment for me, so I shared the contract with a few people to help me understand the fine print. There are a few specific sections I was hoping we could adjust slightly before I sign.",
    ],
  };

  const bullets = chosen
    .map((c: AuditClause, idx: number) => {
      const quoteClean = c.exact_quote.replace(/\s+/g, " ").trim();
      const quoteShort = quoteClean.length > 220 ? `${quoteClean.slice(0, 217)}…` : quoteClean;
      const counterClean = c.suggested_counter_edit.replace(/\s+/g, " ").trim();
      return `${idx + 1}) ${c.category_label} — ${c.section} (page ${c.page})\n   Current wording: “${quoteShort}”\n   My concern: ${c.plain_english}\n   Proposed revision: "${counterClean}"`;
    })
    .join("\n\n");

  const benchmarkParagraph =
    benchmarkName && benchmarkAdvantage
      ? `\nFor context, I am also considering another written offer (${benchmarkName}) where ${benchmarkAdvantage}. Getting closer on the points above would make your offer an easy decision for me.\n`
      : "";

  const closing =
    report.docType === "lease"
      ? "Happy to sign as soon as we have updated language on these points. Could you send over a revised draft, or are you open to a quick 10-minute call this week?"
      : "None of this changes how excited I am about working together — these adjustments would just make it comfortable for me to sign right away. Would you be open to having your team review the proposed wording?";

  const body = [
    greeting,
    "",
    openings[tone].join(" "),
    benchmarkParagraph.trim() ? `\n${benchmarkParagraph.trim()}` : "",
    chosen.length
      ? `Here are the ${chosen.length} specific ${chosen.length === 1 ? "clause" : "clauses"} I flagged:\n\n${bullets}`
      : "I didn't select any specific clauses to include — pick the ones you want from the checklist.",
    "",
    closing,
    "",
    tone === "student" ? "Thanks so much for understanding,\n[Your Name]" : "Best regards,\n[Your Name]",
  ]
    .filter(Boolean)
    .join("\n\n")
    .replace(/\n{4,}/g, "\n\n\n");

  return { subject, body };
}
