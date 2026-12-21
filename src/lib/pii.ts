import type { PiiSummary } from "./types";

interface MaskState {
  maps: Record<keyof Omit<PiiSummary, "total">, Map<string, string>>;
  counters: Record<keyof Omit<PiiSummary, "total">, number>;
}

function createState(): MaskState {
  const maps = {
    emails: new Map<string, string>(),
    phones: new Map<string, string>(),
    names: new Map<string, string>(),
    addresses: new Map<string, string>(),
    ids: new Map<string, string>(),
  };
  return {
    maps,
    counters: { emails: 0, phones: 0, names: 0, addresses: 0, ids: 0 },
  };
}

function replaceWithToken(
  input: string,
  regex: RegExp,
  kind: keyof MaskState["maps"],
  state: MaskState,
  prefix: string,
  groupToMask?: number,
): string {
  return input.replace(regex, (...args) => {
    const raw = groupToMask ? String(args[groupToMask] ?? "") : String(args[0]);
    const clean = raw.trim();
    if (!clean) return String(args[0]);
    const key = clean.toLowerCase();
    let token = state.maps[kind].get(key);
    if (!token) {
      state.counters[kind] += 1;
      token = `[${prefix}_${state.counters[kind]}]`;
      state.maps[kind].set(key, token);
    }
    const full = String(args[0]);
    const idx = full.indexOf(raw);
    if (idx >= 0 && groupToMask) {
      return full.slice(0, idx) + token + full.slice(idx + raw.length);
    }
    return token;
  });
}

const NON_NAMES = new Set([
  "the", "and", "for", "any", "all", "not", "may", "shall", "must", "will", "this", "that",
  "with", "from", "hereby", "between", "landlord", "tenant", "company", "employee", "employer",
  "intern", "candidate", "agreement", "lease", "section", "month", "january", "february", "march",
  "april", "june", "july", "august", "september", "october", "november", "december",
  "premises", "email", "phone", "signature", "date", "address", "unit", "street", "company",
]);

function looksLikePersonalName(name: string): boolean {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2 || parts.length > 3) return false;
  return parts.every((p) => /^[A-Z][a-zA-Z.'-]{1,24}$/.test(p) && !NON_NAMES.has(p.toLowerCase()));
}

function maskNames(text: string, state: MaskState): string {
  let out = text;
  // Labeled fields: "Tenant: Daniel Mercer", "Employee Name: Priya Shah", "Landlord: ..."
  const labelRegex =
    /(\b(?:Tenant(?:\s*Name)?|Landlord(?:\s*Name)?|Employee(?:\s*Name)?|Employer(?:\s*Name)?|Candidate(?:\s*Name)?|Intern(?:\s*Name)?|Student(?:\s*Name)?|Recipient(?:\s*Name)?|Contractor(?:\s*Name)?|Full\s*Name|Signed\s+by|Signature|Printed\s*Name|Prepared\s+for)\s*[:–-]\s*)([A-Z][a-zA-Z.'-]+(?:[ \t]+[A-Z][a-zA-Z.'-]+){1,2})/g;
  out = replaceWithToken(out, labelRegex, "names", state, "NAME", 2);

  // Greetings and sign-offs
  out = replaceWithToken(
    out,
    /(\b(?:Dear|Hi|Sincerely|Best regards|Regards|Warmly),?\s+)([A-Z][a-zA-Z.'-]+(?:[ \t]+[A-Z][a-zA-Z.'-]+){0,2})(?=,|\n)/g,
    "names",
    state,
    "NAME",
    2,
  );

  // Honorifics: Mr. Daniel Mercer / Dr. A. Patel
  out = out.replace(
    /\b(Mr\.|Ms\.|Mrs\.|Dr\.)\s+([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+)?)/g,
    (full, title: string, name: string) => {
      if (title === "Dr." && /University|Hospital/.test(name)) return full;
      const key = name.toLowerCase();
      let token = state.maps.names.get(key);
      if (!token) {
        state.counters.names += 1;
        token = `[NAME_${state.counters.names}]`;
        state.maps.names.set(key, token);
      }
      return `${title} ${token}`;
    },
  );

  // Introductory legal line: "between Daniel Mercer ... and ..."
  const introRe =
    /(\bbetween\s+)([A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){1,2})(,?\s+(?:an?\s+|the\s+)?(?:individual|tenant|employee|intern|freelancer|resident|party))/gi;
  out = out.replace(introRe, (full, pre: string, candidate: string, post: string) => {
    if (!looksLikePersonalName(candidate)) return full;
    const key = candidate.toLowerCase();
    let token = state.maps.names.get(key);
    if (!token) {
      state.counters.names += 1;
      token = `[NAME_${state.counters.names}]`;
      state.maps.names.set(key, token);
    }
    return `${pre}${token}${post}`;
  });

  return out;
}

export interface MaskResult {
  text: string;
  pii: PiiSummary;
}

export function mergePiiSummaries(items: PiiSummary[]): PiiSummary {
  return items.reduce(
    (acc, p) => ({
      total: acc.total + p.total,
      emails: acc.emails + p.emails,
      phones: acc.phones + p.phones,
      names: acc.names + p.names,
      addresses: acc.addresses + p.addresses,
      ids: acc.ids + p.ids,
    }),
    { total: 0, emails: 0, phones: 0, names: 0, addresses: 0, ids: 0 },
  );
}

/** Masks personal identifiers with deterministic per-token placeholders. */
export function maskPII(input: string): MaskResult {
  const state = createState();
  let text = input;

  // Emails
  text = replaceWithToken(
    text,
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    "emails",
    state,
    "EMAIL",
  );

  // US/intl phone formats
  text = replaceWithToken(
    text,
    /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)\s*|\d{3}[\s.-])\d{3}[\s.-]\d{4}(?!\d)/g,
    "phones",
    state,
    "PHONE",
  );

  // SSN / government ID style numbers
  text = replaceWithToken(text, /\b\d{3}-\d{2}-\d{4}\b/g, "ids", state, "ID");

  // Street addresses: 418 Cypress Avenue / 12 Market St., Apt 4
  text = replaceWithToken(
    text,
    /\b\d{1,5}\s+[A-Z][A-Za-z0-9.'-]*(?:\s+[A-Z][A-Za-z0-9.'-]*){0,3}\s(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?|Lane|Ln\.?|Drive|Dr\.?|Court|Ct\.?|Way|Place|Pl\.?)(?:\s*,?\s*(?:Apt\.?|Apartment|Unit|Suite|Ste\.?|#)\s*[A-Za-z0-9-]+)?/g,
    "addresses",
    state,
    "ADDRESS",
  );

  // Personal names (after non-name passes so tokens never match name patterns)
  text = maskNames(text, state);

  const pii: PiiSummary = {
    total: 0,
    emails: state.maps.emails.size,
    phones: state.maps.phones.size,
    names: state.maps.names.size,
    addresses: state.maps.addresses.size,
    ids: state.maps.ids.size,
  };
  pii.total = pii.emails + pii.phones + pii.names + pii.addresses + pii.ids;

  return { text, pii };
}

/** Counts [EMAIL_1]-style placeholders already present — idempotent across client + server masking. */
export function summarizeTokens(text: string): PiiSummary {
  const buckets: Record<"EMAIL" | "PHONE" | "NAME" | "ADDRESS" | "ID", Set<string>> = {
    EMAIL: new Set(), PHONE: new Set(), NAME: new Set(), ADDRESS: new Set(), ID: new Set(),
  };
  const re = /\[(EMAIL|PHONE|NAME|ADDRESS|ID)_\d+\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const key = m[1] as keyof typeof buckets;
    buckets[key].add(m[0]);
  }
  const p = {
    emails: buckets.EMAIL.size,
    phones: buckets.PHONE.size,
    names: buckets.NAME.size,
    addresses: buckets.ADDRESS.size,
    ids: buckets.ID.size,
    total: 0,
  };
  p.total = p.emails + p.phones + p.names + p.addresses + p.ids;
  return p;
}

const TITLE_SAFE_WORDS = new Set([
  "the", "and", "for", "with", "from", "your", "our", "lease", "rental", "residential", "apartment",
  "agreement", "contract", "offer", "letter", "internship", "intern", "job", "salary", "software",
  "engineering", "engineer", "freelance", "freelancer", "independent", "contractor", "terms", "conditions",
  "service", "services", "software", "saas", "nda", "ip", "risk", "score", "audit", "report", "clause",
  "lens", "sample", "demo", "shared", "private", "clean", "high", "medium", "low", "draft", "final",
  "maple", "court", "kestrel", "systems", "meridian", "cloud", "helios", "labs", "corp", "llc", "inc",
  "residence", "tenancy", "sublease", "sublet", "room", "flat", "housing", "march", "june", "july",
  "august", "summer", "spring", "fall", "winter", "autumn", "pasted", "clauses", "text", "new", "uploaded",
  "integration", "test", "employment", "remittance", "commercial", "vendor", "client", "consulting",
]);

/** For public titles & filenames: fail-safe whitelist scrubbing of personal-name-like words. */
export function maskTitlePII(text: string): string {
  const base = maskPII(text.replace(/_/g, " ")).text;
  const parts = base.split(/(\s+)/);
  const out: string[] = [];
  for (const part of parts) {
    if (!part || /^\s+$/.test(part)) {
      out.push(part);
      continue;
    }
    if (part.includes("[") || part.includes("]")) {
      out.push(part);
      continue;
    }
    const clean = part.replace(/[^A-Za-z-]/g, "");
    const looksProper =
      /^[A-Z][A-Za-z-]{1,}$/.test(clean) && !TITLE_SAFE_WORDS.has(clean.toLowerCase());
    out.push(looksProper ? "NAMETOKEN" : part);
  }
  return out.join("").replace(/(?:NAMETOKEN[\s._-]*)+/g, "[NAME]");
}

const PROSE_SAFE_CAPITALS = new Set([
  "if", "the", "this", "that", "it", "you", "your", "they", "their", "tenant", "landlord", "company",
  "intern", "employer", "employee", "worker", "client", "one", "any", "no", "all", "both", "under",
  "when", "also", "here", "even", "simply", "none", "putting", "signing", "each", "either", "nothing",
  "these", "those", "landlord's", "company's", "landlord's", "proposed", "propose", "section", "clause",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "january", "february",
  "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
]);

/** Defense-in-depth for stored plain-English prose: masks unlabelled "Firstname Lastname" pairs. */
export function maskProsePII(text: string): string {
  const masked = maskPII(text).text;
  return masked.replace(/\b([A-Z][a-z]{2,20})[ \t]+([A-Z][a-z]{2,20})\b/g, (full, w1: string, w2: string) => {
    if (PROSE_SAFE_CAPITALS.has(w1.toLowerCase()) || PROSE_SAFE_CAPITALS.has(w2.toLowerCase())) return full;
    return "[NAME_1]";
  });
}
