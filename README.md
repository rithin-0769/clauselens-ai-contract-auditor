# ClauseLens — AI Contract, Rental Lease & Job Offer Red-Flag Auditor

A spatial legal fine-print auditor built for students, renters, interns, and freelancers. Instead of dumping a wall of AI chat, ClauseLens maps flagged clauses directly onto the document pages, computes a **deterministic 0–100 Risk Score**, and drafts side-by-side counter-edits and a negotiation email that cites exact passages.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Editorial ink hero, animated Risk Score 68 dial + sparklines, overlapping intake card, playable demo-upload cinematic (sliding redaction blocks + 3-wave highlighting), severity swatches, dual marquees, sliced intro, scroll-focus verbs, Recharts risk lab, "Nothing Is Uploaded" mint cursor trail + live in-browser PII playground |
| `/audit` | Side-by-side Audit Studio (preloaded with Maple Court Lease at **Risk Score 68**, Kestrel Internship Offer at **93**, and Meridian clean offer at **14**). Linked `<mark>` highlights, Recharts category bars cross-highlighting clauses on hover, side-by-side & LCS redline diff views, live negotiated projection, editable counter-edits, negotiation email composer, shareable read-only link modal, JSON schema & prompt inspector |
| `/compare` | Two-offer comparison (3 built-in offers + upload/paste custom offers into slots A or B): Recharts radar overlay, head-to-head term matrix with expandable exact quotes, and "negotiate weaker offer toward stronger benchmark" emails |
| `/reports` | Built-in sample reports + live recent read-only snapshots from PostgreSQL |
| `/report/[slug]` | Print-friendly read-only snapshot (samples: `sample-lease`, `sample-offer`, `sample-meridian`). Click quotes to jump between document and findings, toggle inline redline diffs, filter by severity |
| `POST /api/audit` | Masked text/pages → clause chunking → optional strict-JSON LLM (OpenAI / Anthropic) with deterministic rules engine fallback → deterministic TypeScript scoring |
| `POST /api/reports` | Sanitizes & masks a snapshot, stores only redacted findings + redacted working text in `audit_reports`, returns `/report/cl-…` slug |

## Engineering Story

1. **Client-side parsing (no files on disk)** — `pdfjs-dist` (PDF) and Mammoth (`mammoth.browser.min.js` lazy-loaded from `/public/vendor`) unpack PDF/DOCX inside the browser tab. PDF text items are bucketed into lines by vertical coordinate (`±3.2px` tolerance) and ordered left-to-right so columns don't scramble.
2. **PII masking in JS, then defense-in-depth on server** — emails, phones, SSN-style IDs, street addresses, and contextually-labeled names become stable tokens (`[EMAIL_1]`, `[NAME_1]`, `[ADDRESS_1]`). Token counting (`summarizeTokens`) is idempotent so counts stay accurate whether masking happens on client or server. Public share endpoints apply extra whitelist scrubbing on titles/filenames and prose-pair masking on findings.
3. **Offset-preserving chunking** — `src/lib/chunker.ts` finds numbered section headers (`§`, `1.`, `4.2`, `Article`, `Section`) and slices `pageText.slice(start, end)` using exact offsets, falling back to paragraph/sentence spans for unnumbered text.
4. **Strict JSON Schema + LLM prompt (optional)** — `src/lib/audit-prompt.ts` defines `CLAUSE_JSON_SCHEMA` (OpenAI `strict: true` compatible) and `SYSTEM_AUDIT_PROMPT`. Only masked chunks are sent. Returned `exact_quote` strings are verified verbatim against the source chunk (with a whitespace-tolerant span finder that returns the exact source slice). Any failure falls back to the deterministic rules engine in `src/lib/rules-engine.ts` (30+ patterns across 12 categories, with parenthesized-number extraction like `sixty (60) days`).
5. **Deterministic scoring in TypeScript** — `computeRiskScore` sums fixed `pointsFor(category, severity)` values (`high = weight`, `medium = round(weight * 0.6)`, `low = max(2, round(weight * 0.25))`), capped at 100. The LLM never computes the score.

### Per-clause JSON fields

```json
{
  "category": "penalty_fees",
  "severity": "high",
  "exact_quote": "…verbatim from the clause…",
  "plain_english": "…plain-English meaning…",
  "suggested_counter_edit": "…drop-in replacement clause…"
}
```

## Local development & database

```bash
npm install
npx drizzle-kit push --config=drizzle.config.json
npm run dev
```

Environment variables:
- `DATABASE_URL` (required for `/api/reports` and `/reports`; the app degrades gracefully on read pages if the DB is unreachable)
- Optional LLM keys (server-only): `OPENAI_API_KEY` (`OPENAI_MODEL`, default `gpt-4o-mini`) or `ANTHROPIC_API_KEY` (`ANTHROPIC_MODEL`, default `claude-3-5-haiku-latest`). Without keys, the deterministic rules engine powers all non-curated uploads.

## Vercel deployment notes

- `next build` is standard Next.js App Router. PDF worker (`/pdf.worker.min.mjs`), character maps (`/cmaps`), standard fonts (`/standard_fonts`), fonts, and Mammoth browser bundle are self-hosted in `public/`, so no external CDN is needed at runtime.
- Provision Postgres (Neon / Vercel Postgres), set `DATABASE_URL`, run Drizzle push against that database (`DATABASE_URL=... npx drizzle-kit push --force` with an env-backed config or `psql` on a simple DDL for `audit_reports`).
- Add `OPENAI_API_KEY` and/or `ANTHROPIC_API_KEY` in Project Settings → Environment Variables to enable live LLM structured extraction on uploaded contracts. The `/api/audit` function sets `maxDuration = 60` for LLM batches.

*ClauseLens is a comprehension and drafting aid, not legal advice.*
