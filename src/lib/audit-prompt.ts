import { CATEGORY_KEYS } from "./categories";

export const CLAUSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["clauses"],
  properties: {
    clauses: {
      type: "array",
      description: "Risky or one-sided clauses found in the provided chunks. Omit harmless boilerplate.",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "chunk_index",
          "category",
          "severity",
          "exact_quote",
          "plain_english",
          "suggested_counter_edit",
          "why_it_matters",
        ],
        properties: {
          chunk_index: {
            type: "integer",
            description: "The index value of the input chunk this quote came from.",
          },
          category: {
            type: "string",
            enum: CATEGORY_KEYS,
            description: "Single best-fit risk category.",
          },
          severity: {
            type: "string",
            enum: ["low", "medium", "high"],
            description:
              "high = financially dangerous, waives core rights/IP, or heavily one-sided. medium = negotiable friction or asymmetric burden. low = minor watch item worth clarifying.",
          },
          exact_quote: {
            type: "string",
            description: "Verbatim substring copied character-for-character from the chunk. Never paraphrase here.",
          },
          plain_english: {
            type: "string",
            description: "1-2 sentences (max 55 words) explaining what this actually means in plain English for a student, renter, or freelancer.",
          },
          suggested_counter_edit: {
            type: "string",
            description: "Drop-in replacement contract wording that is specific, balanced, and legally coherent. Keep numbers concrete.",
          },
          why_it_matters: {
            type: "string",
            description: "One short concrete consequence sentence (e.g. what it could cost in dollars, time, or career mobility).",
          },
        },
      },
    },
  },
} as const;

export const SYSTEM_AUDIT_PROMPT = `You are ClauseLens, a precise contract red-flag auditor for students, renters, interns, and freelancers. You are NOT a lawyer and do not give legal advice — you translate dense contract language and draft balanced counter-proposals.

RULES:
1. Analyze ONLY the numbered chunks supplied by the user. Do not invent facts or clauses.
2. Return strict JSON matching the provided schema. No markdown fences, no commentary outside JSON.
3. "exact_quote" MUST be an exact, unbroken character-for-character substring of that chunk's text. Never fix typos, shorten with ellipses, or change capitalization.
4. Leave placeholders like [EMAIL_1], [NAME_1], [PHONE_1] untouched. Never try to guess the real identity behind a placeholder.
5. Flag clauses that shift unfair risk onto the signer: auto-renewal lock-ins, long or one-way notice periods, punitive penalties/late fees, non-refundable deposits, personal indemnity for the other side's negligence, IP assignment over side projects or prior work, non-competes longer than 6 months or applying to interns, unpaid overtime expectations, clawback of bonuses/relocation on termination, unilateral fee/duty changes, home entry without reasonable notice, and blanket arbitration/class-action waivers.
6. "plain_english" should sound like a sharp, trustworthy friend explaining over coffee — specific, zero jargon, state the trap in plain words.
7. "suggested_counter_edit" must be ready to paste into a negotiation email or contract markup: balanced, specific, and realistic (e.g., mutual 30-day notice, 1 month rent early-exit cap after month 6, carve-out for personal projects built on personal time/equipment, non-refundable fees removed and deposits itemized, liability limited to negligence, non-compete narrowed or deleted).
8. If a chunk is standard and reasonable, omit it rather than manufacturing a problem.`;

export function buildUserPromptForChunks(
  docTypeLabel: string,
  chunks: { index: number; section: string; text: string }[],
): string {
  return `Document type: ${docTypeLabel}\nAnalyze these clause chunks and return JSON matching the schema:\n\n${chunks
    .map((c) => `[CHUNK index=${c.index} | ${c.section}]\n${c.text}`)
    .join("\n\n---\n\n")}`;
}
