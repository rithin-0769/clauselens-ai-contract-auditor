import { runAuditPipeline } from "@/lib/audit-pipeline";
import { CLAUSE_JSON_SCHEMA } from "@/lib/audit-prompt";
import type { AuditReport, DocType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return Response.json({
    ok: true,
    description: "POST { pages?: string[], text?: string, docType?: 'lease'|'offer'|'freelance'|'terms'|'auto', demo?: 'lease'|'offer'|'meridian', fileName?: string } -> strict JSON clauses + deterministic score",
    schema: CLAUSE_JSON_SCHEMA,
  });
}

export async function POST(req: Request) {
  try {
    const rawLen = Number(req.headers.get("content-length") ?? "0");
    if (rawLen > 1_500_000) {
      return Response.json(
        { error: "Document text is too large for a single request (limit ~1.4 MB of text)." },
        { status: 413 },
      );
    }
    const body = (await req.json()) as Record<string, unknown>;
    const pages = Array.isArray(body.pages)
      ? body.pages.filter((p): p is string => typeof p === "string").slice(0, 60)
      : undefined;
    const text = typeof body.text === "string" ? body.text.slice(0, 200000) : undefined;
    const demo =
      body.demo === "lease" || body.demo === "offer" || body.demo === "meridian" ? body.demo : undefined;
    const docTypeRaw = body.docType;
    const docType: DocType | "auto" =
      docTypeRaw === "lease" ||
      docTypeRaw === "offer" ||
      docTypeRaw === "freelance" ||
      docTypeRaw === "terms" ||
      docTypeRaw === "auto"
        ? docTypeRaw
        : "auto";

    if (!demo && !text && (!pages || pages.join("").trim().length < 80)) {
      return Response.json(
        { error: "Please provide at least 80 characters of contract text, or choose a demo document." },
        { status: 400 },
      );
    }

    const report: AuditReport = await runAuditPipeline({
      demo,
      pages,
      text,
      docType,
      fileName: typeof body.fileName === "string" ? body.fileName.slice(0, 180) : undefined,
      title: typeof body.title === "string" ? body.title.slice(0, 120) : undefined,
    });

    return Response.json(report, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Audit failed unexpectedly.";
    return Response.json({ error: message }, { status: 500 });
  }
}
