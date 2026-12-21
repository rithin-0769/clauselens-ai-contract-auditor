import type { PiiSummary } from "./types";
import { maskPII } from "./pii";

export interface ExtractedDocument {
  pages: string[];
  kind: "pdf" | "docx" | "txt";
  originalPageCount: number;
  truncated: boolean;
}

export interface ClientMaskedPayload {
  pages: string[];
  clientPii: PiiSummary;
}

/** Masks PII in the browser before text ever leaves the device. */
export function maskPagesOnClient(rawPages: string[]): ClientMaskedPayload {
  const effective = rawPages.map((p) => p.replace(/\r\n/g, "\n")).filter((p) => p.trim().length > 0);
  const pagesToUse = effective.length ? effective : rawPages;
  const masked = maskPII(pagesToUse.join("\n\f\n"));
  const split = masked.text.split("\n\f\n");
  const pages = split.length === pagesToUse.length ? split : pagesToUse.map((p) => maskPII(p).text);
  // Summarize unique tokens so re-masking on server is unnecessary for counts
  const buckets = { emails: new Set<string>(), phones: new Set<string>(), names: new Set<string>(), addresses: new Set<string>(), ids: new Set<string>() };
  const re = /\[(EMAIL|PHONE|NAME|ADDRESS|ID)_\d+\]/g;
  let m: RegExpExecArray | null;
  const all = pages.join("\n");
  while ((m = re.exec(all)) !== null) {
    const mapKey = { EMAIL: "emails", PHONE: "phones", NAME: "names", ADDRESS: "addresses", ID: "ids" }[m[1]] as keyof typeof buckets;
    buckets[mapKey].add(m[0]);
  }
  const clientPii: PiiSummary = {
    emails: buckets.emails.size,
    phones: buckets.phones.size,
    names: buckets.names.size,
    addresses: buckets.addresses.size,
    ids: buckets.ids.size,
    total: 0,
  };
  clientPii.total = clientPii.emails + clientPii.phones + clientPii.names + clientPii.addresses + clientPii.ids;
  return { pages, clientPii };
}

function loadScriptOnce(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Browser environment required"));
      return;
    }
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if ((window as unknown as Record<string, unknown>).mammoth) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load DOCX reader.")), { once: true });
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.id = id;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load DOCX reader script."));
    document.head.appendChild(s);
  });
}

interface PdfTextItemLike {
  str?: string;
  transform?: number[];
  hasEOL?: boolean;
}

async function extractPdf(file: File, onProgress?: (msg: string) => void): Promise<ExtractedDocument> {
  onProgress?.("Loading PDF reader in your browser…");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({
    data,
    cMapUrl: "/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/standard_fonts/",
  });
  const doc = await task.promise;
  const totalPages = doc.numPages;
  const maxPages = Math.min(totalPages, 40);
  const pages: string[] = [];

  for (let p = 1; p <= maxPages; p++) {
    onProgress?.(`Reading page ${p} of ${maxPages} locally…`);
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items: { x: number; y: number; str: string; eol: boolean }[] = [];
    for (const raw of content.items as PdfTextItemLike[]) {
      if (!raw.str || typeof raw.str !== "string") continue;
      const t = raw.transform ?? [1, 0, 0, 1, 0, 0];
      items.push({ x: t[4] ?? 0, y: t[5] ?? 0, str: raw.str, eol: Boolean(raw.hasEOL) });
    }

    // Group into visual lines by vertical position (y desc), then left-to-right (x asc)
    items.sort((a, b) => Math.abs(a.y - b.y) > 3.2 ? b.y - a.y : a.x - b.x);
    const lines: { y: number; parts: { x: number; str: string }[] }[] = [];
    for (const it of items) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= 3.2 && !it.eol) {
        last.parts.push({ x: it.x, str: it.str });
      } else {
        lines.push({ y: it.y, parts: [{ x: it.x, str: it.str }] });
      }
    }
    const lineStrings = lines.map((ln) => {
      const sorted = [...ln.parts].sort((a, b) => a.x - b.x);
      let out = "";
      for (const part of sorted) {
        if (out.length > 0 && !/\s$/.test(out) && !/^\s/.test(part.str) && !/^[,.;:)\]]/.test(part.str)) {
          out += " ";
        }
        out += part.str;
      }
      return out.replace(/\s+/g, " ").trimEnd();
    });

    // Preserve paragraph spacing where vertical gaps are large
    const pageLines: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (i > 0 && lines[i - 1].y - lines[i].y > 18) pageLines.push("");
      pageLines.push(lineStrings[i]);
    }
    pages.push(pageLines.join("\n").trim());
  }

  const totalChars = pages.join("").replace(/\s/g, "").length;
  if (totalChars < 120) {
    throw new Error(
      `We only found ${totalChars} selectable characters in this PDF — it looks like a scanned image of paper. ClauseLens never uploads raw files or runs cloud OCR on them. Please paste the clauses as text, or upload an OCR'd/text-based PDF.`,
    );
  }

  await task.destroy();
  return { pages, kind: "pdf", originalPageCount: totalPages, truncated: totalPages > maxPages };
}

function splitEstimatedPages(text: string, targetChars = 3400): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  const pages: string[] = [];
  let current: string[] = [];
  let size = 0;
  for (const para of paragraphs) {
    if (size + para.length > targetChars && current.length > 0) {
      pages.push(current.join("\n\n"));
      current = [];
      size = 0;
    }
    current.push(para);
    size += para.length;
  }
  if (current.length) pages.push(current.join("\n\n"));
  return pages.length ? pages : [text.trim()];
}

async function extractDocx(file: File, onProgress?: (msg: string) => void): Promise<ExtractedDocument> {
  onProgress?.("Loading DOCX reader locally…");
  await loadScriptOnce("/vendor/mammoth.browser.min.js", "mammoth-browser-script");
  const mammoth = (window as unknown as {
    mammoth?: {
      extractRawText: (arg: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string; messages?: unknown[] }>;
    };
  }).mammoth;
  if (!mammoth) throw new Error("DOCX parser failed to initialize.");
  const arrayBuffer = await file.arrayBuffer();
  onProgress?.("Unzipping .docx paragraphs on your device…");
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value.replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 100) {
    throw new Error("This .docx had very little text inside. Try pasting the contract text instead.");
  }
  const pages = splitEstimatedPages(text);
  return { pages, kind: "docx", originalPageCount: pages.length, truncated: false };
}

export async function extractFileInBrowser(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<ExtractedDocument> {
  if (file.size > 30 * 1024 * 1024) {
    throw new Error("That file is over 30 MB. Try exporting just the main agreement pages as a smaller PDF.");
  }
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    return extractPdf(file, onProgress);
  }
  if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
    return extractDocx(file, onProgress);
  }
  if (file.type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".md")) {
    onProgress?.("Reading text file locally…");
    const text = await file.text();
    if (!text.trim()) throw new Error("That file is empty.");
    const pages = text.includes("\f") ? text.split(/\f+/).filter((p) => p.trim()) : [text.trim()];
    return { pages, kind: "txt", originalPageCount: pages.length, truncated: false };
  }
  throw new Error("Unsupported file type. Drop a PDF, .docx, or .txt contract.");
}
