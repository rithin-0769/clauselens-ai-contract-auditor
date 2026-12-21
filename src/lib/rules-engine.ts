import { CATEGORIES, pointsFor } from "./categories";
import type { AuditClause, CategoryKey, Chunk, DocType, Severity } from "./types";

interface Ctx {
  text: string;
  docType: DocType;
  dollars: number | null;
  days: number | null;
  months: number | null;
  percent: number | null;
}

interface Rule {
  id: string;
  category: CategoryKey;
  severity: Severity;
  priority: number;
  docTypes?: DocType[];
  pattern: RegExp;
  upgrade?: (ctx: Ctx) => Severity | null;
  explain: (ctx: Ctx) => string;
  counter: (ctx: Ctx) => string;
  why: (ctx: Ctx) => string;
}

const WORD_MONTHS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, six: 6, twelve: 12, eighteen: 18, "twenty-four": 24,
};

function extractCtx(text: string, docType: DocType): Ctx {
  const dollarMatch = text.match(/\$\s?([\d,]+(?:\.\d{1,2})?)/);
  const dayMatch = text.match(/\b(\d{1,3})\)?\s*(?:calendar\s+|business\s+|written\s+)?days?\b/i);
  const wordDayMatch = text.match(/\b(thirty|sixty|ninety|forty-five|twenty-one|fifteen|fourteen|ten|seven)\s*(?:\(\d+\))\s*(?:calendar\s+|written\s+)?days?/i) ||
    text.match(/\b(thirty|sixty|ninety|forty-five|twenty-one|fifteen|fourteen|ten|seven)[\s-]+days?/i);
  const WORD_DAYS: Record<string, number> = {
    thirty: 30, sixty: 60, ninety: 90, "forty-five": 45, "twenty-one": 21, fifteen: 15, fourteen: 14, ten: 10, seven: 7,
  };
  const monthMatch = text.match(/\b(\d{1,2})\)?\s*[-\s]months?\b/i);
  const wordMonthMatch = text.match(/\b(one|two|three|four|six|twelve|eighteen)\s*(?:\(\d+\)\s*)?months?\b/i);
  const yearMatch = text.match(/\b(\d{1,2})\s*(?:-|\s+)year/i);
  const pctMatch = text.match(/\b(\d{1,3}(?:\.\d+)?)\s*%/);

  let months: number | null = monthMatch ? Number(monthMatch[1]) : null;
  if (!months && wordMonthMatch) months = WORD_MONTHS[wordMonthMatch[1].toLowerCase()] ?? null;
  if (!months && yearMatch) months = Number(yearMatch[1]) * 12;

  const days = dayMatch ? Number(dayMatch[1]) : wordDayMatch ? WORD_DAYS[wordDayMatch[1].toLowerCase()] ?? null : null;

  return {
    text,
    docType,
    dollars: dollarMatch ? Number(dollarMatch[1].replace(/,/g, "")) : null,
    days,
    months,
    percent: pctMatch ? Number(pctMatch[1]) : null,
  };
}

const isLeaseLike = (t: string) => /\b(rent|premises|landlord|lease|tenant|dwelling|apartment)\b/i.test(t);

export const RULES: Rule[] = [
  // IP ASSIGNMENT
  {
    id: "ip-all-inventions",
    category: "ip_assignment",
    severity: "high",
    priority: 10,
    pattern: /(?:assign\w*\s+(?:all|any)|hereby\s+assign|agree\s+to\s+assign)[^.;\n]*(?:inventions?|intellectual\s+property|works|code)|all\s+(?:inventions|ideas|intellectual\s+property)[^.;\n]*(?:assigned|belong)/i,
    explain: (c) =>
      c.text.toLowerCase().includes("relat") || c.text.toLowerCase().includes("conceiv")
        ? "This hands ownership of inventions and work you create to them — worded broadly enough to reach ideas you build on your own time, not just tasks they assign you."
        : "Everything covered here is treated as their property the moment you create it, leaving you little room to reuse general know-how later.",
    counter: () =>
      "Company shall own only work product specifically created by Contributor within the scope of assigned duties during scheduled working hours using Company equipment. Contributor retains all rights to prior works and to independent side projects created on personal time and personal equipment that do not use Confidential Information.",
    why: () => "You could lose the legal right to your own portfolio pieces, side app, or graduation project.",
  },
  {
    id: "ip-prior-and-side",
    category: "ip_assignment",
    severity: "high",
    priority: 11,
    pattern: /(?:prior\s+inventions?|side\s+projects?|personal\s+(?:computer|equipment|time)|outside\s+(?:of\s+)?(?:normal\s+|working\s+)?hours)[^.;\n]*(?:assign|own|belong|company)|(?:company\s+owns?)[^.;\n]*(?:outside|personal\s+(?:time|equipment))/i,
    explain: () =>
      "The ownership net extends to your existing projects, side projects, or work built on personal time and personal devices.",
    counter: () =>
      "Personal and prior creations developed entirely on the signer's own time and personal equipment, without Company confidential information, remain the sole property of the signer. Only deliverables expressly commissioned in writing for this engagement are assigned.",
    why: () => "A side hustle or GitHub repo you started years ago could legally belong to them.",
  },
  {
    id: "ip-work-for-hire",
    category: "ip_assignment",
    severity: "medium",
    priority: 6,
    docTypes: ["freelance", "offer", "terms"],
    pattern: /work[\s-]made[\s-]for[\s-]hire|moral\s+rights/i,
    explain: () =>
      "Treats deliverables as works made for hire and may waive moral rights like being credited — normal for paid deliverables, but risky if it sweeps in reusable tools or draft code.",
    counter: () =>
      "Work-made-for-hire assignment applies only to final deliverables upon full payment. Contributor retains ownership of general tools, libraries, templates, and know-how used to create them, granting Client a perpetual non-exclusive license to use them inside the deliverables.",
    why: () => "Unpaid invoices or shared background tools can get tangled up in ownership claims.",
  },

  // NON-COMPETE
  {
    id: "non-compete",
    category: "non_compete",
    severity: "medium",
    priority: 9,
    pattern: /non-?compete|not\s+to\s+compete|competing\s+(?:business|company|products?|services)|similar\s+(?:products?|services)\s+to/i,
    upgrade: (c) => {
      if ((c.months && c.months >= 9) || c.text.toLowerCase().includes("intern")) return "high";
      return null;
    },
    explain: (c) => {
      const dur = c.months ? ` for ${c.months} months` : "";
      return `This restricts where you can work or sell your services${dur} afterward. For a short internship or junior role, that can block entry-level jobs in your field.`;
    },
    counter: (c) =>
      c.docType === "lease"
        ? "Tenant may not operate a retail storefront open to the general public from the unit, but home-based remote work and freelance business activities are permitted."
        : "Delete non-compete restrictions for interns, or limit any restriction to direct named competitors for no more than 3 months and only where required by applicable law.",
    why: () => "Signing casually can quietly lock you out of better jobs or clients right when you need leverage.",
  },
  {
    id: "non-solicit",
    category: "non_compete",
    severity: "medium",
    priority: 5,
    pattern: /non-?solicit|shall\s+not\s+solicit|not\s+to\s+solicit|induce\s+any\s+employee/i,
    upgrade: (c) => (c.months && c.months > 18 ? "high" : null),
    explain: (c) =>
      `Bars you from recruiting former colleagues${c.months ? ` for ${c.months} months` : " for an open-ended period"}. Watch whether it also stops you from working with clients who approach you on their own.`,
    counter: () =>
      "For 6 months following the engagement, Freelancer will not actively solicit employees of Company to leave their employment, excluding general job postings or unsolicited approaches by former colleagues.",
    why: () => "A broad definition of 'solicit' can make ordinary networking a breach.",
  },
  {
    id: "exclusivity",
    category: "non_compete",
    severity: "medium",
    priority: 5,
    pattern: /exclusively|exclusive\s+(?:services|employment|basis)|no\s+other\s+employment|other\s+work\s+without/i,
    explain: () =>
      "Requires you to give them your undivided work capacity — and possibly bars other freelance clients or internships — even when you are not being paid for full-time work.",
    counter: () =>
      "Exclusivity applies only during scheduled hours for which Worker is paid. Outside those hours, Worker is free to take other lawful work that does not conflict with confidential duties.",
    why: () => "You could breach your contract just by taking a second client or campus job.",
  },

  // PENALTY FEES & DEPOSITS
  {
    id: "early-term-penalty",
    category: "penalty_fees",
    severity: "medium",
    priority: 8,
    pattern: /early\s+termination|terminate\s+(?:this\s+)?(?:lease|agreement)\s+early|break\s+(?:the\s+)?lease|liquidated\s+damages|early[\s-]exit\s+(?:fee|penalty)/i,
    upgrade: (c) =>
      (c.months !== null && c.months >= 2) || (c.dollars !== null && c.dollars >= 3000) ? "high" : null,
    explain: (c) => {
      const m = c.months ? `${c.months} months'` : "a steep";
      return `If you leave early, you pay ${m} worth of penalty-style charges${c.dollars ? ` (around $${c.dollars.toLocaleString()} in stated fees)` : ""} rather than just covering the other side's actual cost of finding someone new.`;
    },
    counter: () =>
      "Either party may terminate early on 30 days' written notice. Early-termination compensation for the non-breaching party shall be capped at one (1) month's rent (or contract fee), with mitigation credits for any re-rental or replacement arrangement found sooner.",
    why: () => "An internship offer change, layoff, or move could cost you thousands out of pocket.",
  },
  {
    id: "holdover",
    category: "penalty_fees",
    severity: "medium",
    priority: 7,
    docTypes: ["lease"],
    pattern: /hold[\s-]?over|holdover\s+(?:tenant|rent)|after\s+(?:the\s+)?(?:lease\s+)?expiration/i,
    upgrade: (c) => (c.percent && c.percent >= 150) || /double|twice\s+the/i.test(c.text) ? "high" : null,
    explain: (c) =>
      c.percent
        ? `If you stay even a short time past your lease end date, rent jumps to ${c.percent}% of normal. Courts often uphold agreed surcharges like this unless capped.`
        : "Staying past the lease end date triggers an automatic surcharge — a classic penalty trap when move-in dates for your next place slip by a few days.",
    counter: () =>
      "Holdover occupancy for up to 7 days with landlord's written consent shall be prorated at the existing monthly rent rate. Any holdover rent surcharge shall not exceed 115% of the standard monthly rent without tenant's written agreement.",
    why: () => "A three-day overlap on a cross-country move can turn into a four-figure penalty.",
  },
  {
    id: "late-fees",
    category: "penalty_fees",
    severity: "low",
    priority: 4,
    pattern: /late\s+(?:fee|charge|penalty)|past[-\s]due\s+(?:fee|balance|amount)|delinquent\s+(?:account|balance)/i,
    upgrade: (c) =>
      (c.percent && c.percent > 5) || (c.dollars !== null && c.dollars >= 100) || /per\s+day|daily/i.test(c.text)
        ? "medium"
        : null,
    explain: (c) =>
      `Late payments trigger penalties${c.dollars ? ` starting at $${c.dollars}` : ""}${c.percent ? ` plus ${c.percent}%` : ""}. Stacked flat fees plus daily or percentage interest can snowball fast.`,
    counter: () =>
      "A late fee not exceeding 5% of the overdue amount may be charged only after a written notice and a 5-day cure period, with no compounding daily penalties and a monthly cap of $50.",
    why: () => "One paycheck landing a few days late can trigger stacked daily charges.",
  },
  {
    id: "non-refundable-fee",
    category: "deposits",
    severity: "high",
    priority: 8,
    pattern: /non-?refundable[^.\n]*(?:deposit|fee|cleaning|redecorat|paint)|(?:deposit|security\s+deposit)[^.;\n]*non-?refundable|forfeit\s+(?:the\s+)?(?:security\s+)?deposit/i,
    explain: (c) =>
      c.dollars
        ? `Labels money you pay up front as non-refundable — roughly $${c.dollars.toLocaleString()} mentioned here is gone the moment you sign, regardless of how clean you leave things.`
        : "Turns money labeled as a deposit into money they keep automatically, even if you leave the place spotless.",
    counter: () =>
      "All security deposits are refundable in full except for documented damage beyond normal wear and tear. Any separate cleaning or administrative charge must be capped at actual invoiced cost and refunded if the unit is returned in clean condition.",
    why: () => "Non-refundable language lets a landlord or client keep cash they would normally have to justify.",
  },
  {
    id: "deposit-deductions",
    category: "deposits",
    severity: "medium",
    priority: 5,
    docTypes: ["lease"],
    pattern: /security\s+deposit|return\s+(?:of\s+)?the\s+deposit/i,
    upgrade: (c) => {
      if (/without\s+(?:itemiz|receipt|notice)|at\s+landlord'?s\s+discretion|wear\s+and\s+tear[^.]*deduct/i.test(c.text)) return "high";
      if (c.days && c.days > 45) return "medium";
      return c.days && c.days <= 30 ? "low" : "low";
    },
    explain: (c) =>
      c.days && c.days > 30
        ? `Lets them hold your deposit for ${c.days} days (or use broad discretion over deductions) before returning it, which stretches cash flow after move-out.`
        : "Covers when and how your security deposit comes back. The friction point is vague deduction standards without receipts or photos.",
    counter: () =>
      "The security deposit (one month's rent maximum) will be returned within 21 days of move-out together with an itemized statement and dated receipts/photos for any deduction. Normal wear and tear shall never be deducted.",
    why: () => "Vague deduction wording is how landlords keep hundreds of dollars over paint or cleaning.",
  },

  // NOTICE PERIOD
  {
    id: "long-notice",
    category: "notice_period",
    severity: "medium",
    priority: 6,
    pattern: /(?:\d{1,3}|thirty|sixty|ninety)\)?\s*(?:\(\d{1,3}\)\s*)?(?:calendar\s+|written\s+|business\s+)?days?[^.\n]{0,35}(?:notice|vacate|termination)|(?:notice|notify)[^.\n]{0,35}(?:\d{1,3}|thirty|sixty|ninety)\)?[^.\n]{0,6}days?/i,
    upgrade: (c) => {
      if (c.days !== null && c.days >= 90) return "high";
      if (c.days !== null && c.days >= 60) return "medium";
      return "low";
    },
    explain: (c) =>
      `Requires ${c.days ? `${c.days} days'` : "lengthy advance"} notice to end things cleanly. Miss the window by a day and you can owe another full cycle of rent or fees.`,
    counter: () =>
      "Either party may terminate this agreement by giving at least 30 days' prior written notice (including email notice with delivery confirmation).",
    why: () => "Long notice windows routinely cost tenants an extra month's rent by accident.",
  },
  {
    id: "narrow-notice-method",
    category: "notice_period",
    severity: "medium",
    priority: 5,
    pattern: /notice[^.\n]*(?:certified\s+mail|in\s+person|personal\s+delivery|registered\s+mail)[^.\n]*|(?:certified\s+mail|personal\s+delivery)[^.\n]*notice/i,
    explain: () =>
      "Limits what counts as valid notice to strict methods like certified mail or personal delivery — an email or portal message you send on time might legally not count.",
    counter: () =>
      "Written notice is valid when sent by email with confirmation of transmission, through the online tenant portal with timestamped receipt, or by mail/personal delivery.",
    why: () => "People get charged renewal penalties after emailing notice because 'only certified mail counts.'",
  },

  // AUTO-RENEWAL
  {
    id: "auto-renewal",
    category: "auto_renewal",
    severity: "medium",
    priority: 7,
    pattern: /auto-?renew\w*|automatically\s+(?:renew\w*|extend\w*)|renew\w*\s+for\s+(?:an?\s+)?(?:additional|successive|one-year|12[-\s]month|another)\s+(?:term|period|year)/i,
    upgrade: (c) => (c.months && c.months >= 12 ? "medium" : null),
    explain: () =>
      "If you don't cancel inside a specific window, the contract quietly rolls into a whole new term — often another full year rather than month-to-month.",
    counter: () =>
      "At the end of the initial term, this agreement may continue only on a month-to-month basis upon mutual written agreement, with either party free to terminate on 30 days' written notice. No automatic renewal for an additional fixed term applies.",
    why: () => "Forgetting one calendar reminder can lock you into another 12 months of rent or fees.",
  },

  // UNILATERAL CHANGES
  {
    id: "unilateral-change",
    category: "unilateral",
    severity: "medium",
    priority: 7,
    pattern: /(?:may|reserves?\s+the\s+right\s+to)\s+(?:unilaterally\s+)?(?:increase|change|modify|amend|alter)\s+(?:the\s+)?(?:rent|fees?|terms?|rules?|policies|compensation|salary|benefits?|charges?)|sole\s+discretion[^.\n]*(?:modify|change|amend|determine)/i,
    upgrade: (c) => (/rent|salary|compensation|stipend/i.test(c.text) && /increase|reduce|modify/i.test(c.text) ? "high" : null),
    explain: (c) =>
      /rent|salary|stipend|compensation/i.test(c.text)
        ? "Lets them change what you pay or what you get paid mid-agreement — on short notice and without your signature."
        : "Gives one side the pen to rewrite rules, fees, or policies after you already signed, with your continued stay treated as agreement.",
    counter: () =>
      "Any change to fees, compensation, or material terms requires mutual written consent. Administrative rules may be updated only on 30 days' written notice and may not impose new monetary charges during the current term.",
    why: () => "A fixed 12-month price means little if 'admin fees' can rise with 15 days' notice.",
  },
  {
    id: "clickwrap-modification",
    category: "unilateral",
    severity: "low",
    priority: 3,
    docTypes: ["terms", "freelance"],
    pattern: /continued\s+use[^.\n]*(?:accept|constitute)|posting\s+on\s+(?:our\s+)?website[^.\n]*(?:effective|binding)/i,
    explain: () =>
      "Says that simply keeping an account open after they edit their website's policy page counts as you accepting brand-new legal terms.",
    counter: () =>
      "Material changes to liability, fees, or dispute terms take effect only after 30 days' notice and affirmative acceptance by the user. Users who disagree may export their data and close their account without penalty.",
    why: () => "You can agree to new terms you never actually read.",
  },

  // PRIVACY & ENTRY
  {
    id: "landlord-entry",
    category: "privacy_entry",
    severity: "medium",
    priority: 6,
    docTypes: ["lease"],
    pattern: /enter\s+(?:the\s+)?(?:premises|unit|property|dwelling|apartment)|right\s+(?:of|to)\s+entry|access\s+to\s+the\s+(?:premises|unit)/i,
    upgrade: (c) =>
      /without\s+(?:prior\s+|advance\s+)?notice|at\s+any\s+time|sole\s+discretion/i.test(c.text)
        ? "high"
        : c.text.match(/\b(\d{1,2})\s*(?:hours?|hrs?)/i) && Number(c.text.match(/\b(\d{1,2})\s*(?:hours?|hrs?)/i)?.[1]) < 24
          ? "medium"
          : "low",
    explain: (c) => {
      const hrs = c.text.match(/\b(\d{1,2})\s*(?:hours?|hrs?)/i)?.[1];
      return hrs && Number(hrs) < 24
        ? `Only gives you ${hrs} hours of warning before someone walks into your home — short of the 24–48 hours renters generally expect.`
        : "Defines when and why the landlord can come into your apartment. You want emergencies carved out narrowly and everything else on real notice.";
    },
    counter: () =>
      "Landlord may enter the unit only during reasonable daytime hours (9:00 AM–6:00 PM, Monday–Saturday) on at least 24 hours' prior written notice, except in a genuine emergency threatening immediate damage or safety.",
    why: () => "Short-notice entry rights erode the basic quiet enjoyment you pay rent for.",
  },
  {
    id: "device-monitoring",
    category: "privacy_entry",
    severity: "medium",
    priority: 4,
    docTypes: ["offer", "terms"],
    pattern: /monitor\w*\s+(?:all\s+)?(?:email|devices?|communications?|internet|keystrokes?|activity)|install\s+(?:monitoring\s+)?software/i,
    explain: () =>
      "Lets them monitor devices, accounts, or communications — potentially reaching your personal logins, messages, and files if you mix personal and work devices.",
    counter: () =>
      "Monitoring is limited strictly to Company-owned equipment and Company-managed accounts during business purposes permitted by law. Personal devices and personal accounts are excluded from monitoring.",
    why: () => "Logging into personal email on a monitored work laptop can expose private messages.",
  },

  // LIABILITY
  {
    id: "indemnify",
    category: "liability",
    severity: "medium",
    priority: 8,
    pattern: /indemnif\w*|hold\s+harmless/i,
    upgrade: (c) =>
      /negligence|any\s+and\s+all|gross\s+negligence|even\s+if\s+caused\s+by/i.test(c.text) ? "high" : null,
    explain: (c) =>
      /negligence/i.test(c.text)
        ? "You agree to pay for the other side's legal bills and losses even if their own carelessness caused the problem. That is a massive transfer of risk onto an individual."
        : "You promise to cover their legal costs and damages from third-party claims connected to your work or tenancy. Without limits, 'connected to' can mean almost anything.",
    counter: () =>
      "Each party shall be responsible only for damages to the extent caused by its own proven negligence or willful misconduct. Neither party shall be liable for indirect, incidental, or consequential damages, and liability for non-injury claims shall not exceed fees paid under this agreement.",
    why: () => "One lawsuit could land you with their lawyer's bills — which can exceed your whole year's pay.",
  },
  {
    id: "no-liability-waiver",
    category: "liability",
    severity: "medium",
    priority: 6,
    pattern: /not\s+(?:be\s+)?liable\s+for|no\s+liability\s+for|waive\w*\s+all\s+(?:claims?|rights?|liability)|release\s+(?:the\s+)?(?:landlord|company)\s+from/i,
    upgrade: (c) => (/personal\s+injury|injury\s+or\s+death|negligence|mold|flooding|fire/i.test(c.text) ? "high" : null),
    explain: () =>
      "Shifts the risk of property damage, injuries, or losses off their shoulders and onto yours — sometimes even when building problems or their maintenance failures caused it.",
    counter: () =>
      "Landlord/Company is not relieved of liability for losses caused by its negligence, failure to maintain required systems, or violation of applicable safety laws. Neither party is liable for the other's lost profits.",
    why: () => "If a pipe bursts or faulty wiring causes a loss, you could be stuck paying while they walk away.",
  },
  {
    id: "personal-liability",
    category: "liability",
    severity: "high",
    priority: 8,
    pattern: /personally\s+(?:liable|responsible)|personal\s+guarantee|jointly\s+and\s+severally\s+liable/i,
    explain: () =>
      "Makes you personally on the hook — your savings, not a company's or co-signer's — for obligations under the agreement.",
    counter: () =>
      "Obligations under this agreement are corporate obligations only. No individual signer, intern, or freelancer gives a personal guarantee of performance or debts of any corporate entity.",
    why: () => "Personal guarantees bypass normal corporate liability shields.",
  },

  // RIGHTS WAIVERS / ARBITRATION
  {
    id: "jury-class-waiver",
    category: "rights_waiver",
    severity: "medium",
    priority: 6,
    pattern: /binding\s+arbitration|waive\w*[^.\n]*jury\s+trial|class\s+action\s+waiver|waive\w*[^.\n]*(?:class\s+action|collective\s+action)|waive\s+your\s+right\s+to\s+sue/i,
    upgrade: (c) => (/jury|class\s+action|collective\s+action|small\s+claims/i.test(c.text) ? "high" : null),
    explain: (c) =>
      /class|collective|jury/i.test(c.text)
        ? "Takes away your right to a jury trial and bars banding together with other workers or tenants over the same issue. Disputes go one-by-one into private arbitration instead."
        : "Routes legal disputes into private arbitration rather than open court — cheaper and quieter for the company, harder to appeal, and harder to share costs.",
    counter: () =>
      "Both parties retain the right to bring individual claims in small claims court, and no provision waives non-waivable statutory rights or rights under local landlord-tenant law. Any arbitration shall be at the Company's/Landlord's expense and held locally.",
    why: () => "Individual arbitration rarely deters patterns like systemic unpaid overtime.",
  },
  {
    id: "non-disparagement",
    category: "rights_waiver",
    severity: "medium",
    priority: 4,
    pattern: /non-?disparag\w*|not\s+(?:to\s+)?(?:make|say|publish)[^.\n]*(?:negative|disparaging)|prohibited\s+from\s+(?:criticizing|posting\s+reviews)/i,
    explain: () =>
      "Stops you from speaking negatively about your experience — worded broadly enough that you might hesitate to warn a friend or post an honest review.",
    counter: () =>
      "Any non-disparagement clause applies only to knowingly false statements of fact and expressly excludes honest reviews, truthful statements to government agencies, and protected whistleblowing or labor discussions.",
    why: () => "Overbroad speech restrictions can chill honest reviews and lawful reporting.",
  },

  // COMPENSATION & CLAWBACKS
  {
    id: "clawback",
    category: "compensation",
    severity: "medium",
    priority: 8,
    docTypes: ["offer", "freelance"],
    pattern: /clawback|repay\w*[^.\n]*(?:bonus|stipend|relocation|signing)|reimburse[^.\n]*(?:bonus|relocation)|return[^.\n]*(?:signing\s+bonus|relocation\s+allowance)/i,
    upgrade: (c) =>
      c.months && c.months >= 12 && !/prorat/i.test(c.text) ? "high" : c.months && c.months >= 12 ? "medium" : null,
    explain: (c) =>
      `If you leave early${c.months ? ` within ${c.months} months` : ""}, you have to hand back money you already spent on moving or your bonus${/prorat/i.test(c.text) ? " (with partial prorating)" : " — not prorated for time worked"}.`,
    counter: () =>
      "Any bonus or relocation repayment obligation shall decline on a straight-line monthly prorated basis over 6 months of active service, apply only if the employee voluntarily resigns (not on termination without cause, layoff, or non-conversion of an internship), and be capped at the net after-tax amount actually received.",
    why: () => "Quitting a bad-fit job could leave you owing thousands on money already spent on rent and moving.",
  },
  {
    id: "withhold-pay",
    category: "compensation",
    severity: "high",
    priority: 9,
    pattern: /withhold\s+(?:from\s+)?(?:wages|pay|salary|stipend)|deduct\s+from\s+(?:your\s+)?(?:wages|pay|salary|final\s+pay)|forfeit\s+(?:your\s+)?(?:unpaid\s+|final\s+)?(?:salary|wages|stipend|pay)/i,
    explain: () =>
      "Lets them dock or withhold money you already earned as a punishment — for things like giving short notice or a disputed expense.",
    counter: () =>
      "All hours worked and vested wages will be paid in full on the regular pay date in compliance with wage law. Disputed expenses or damages will never be deducted from earned wages without the worker's separate written authorization after the fact.",
    why: () => "Wage deduction penalties for quitting are illegal in many places, but enforcing that takes time and stress.",
  },
  {
    id: "discretionary-pay",
    category: "compensation",
    severity: "low",
    priority: 4,
    docTypes: ["offer", "freelance"],
    pattern: /(?:bonus|commission|stipend)[^.\n]*sole\s+discretion|discretionary\s+(?:bonus|payment)/i,
    explain: () =>
      "Describes pay that looks like part of the package as purely optional — you cannot count on it in your budget because they decide whether and how much to pay.",
    counter: () =>
      "Compensation will be stated as guaranteed fixed amounts payable on a set schedule. Any performance bonus shall have objective, written criteria with a minimum guaranteed payout.",
    why: () => "Quoted total compensation and real take-home pay can be thousands apart.",
  },

  // HOURS & PROBATION
  {
    id: "overtime-unpaid",
    category: "work_hours",
    severity: "high",
    priority: 7,
    docTypes: ["offer", "freelance"],
    pattern: /overtime[^.\n]*(?:unpaid|without\s+(?:additional\s+)?(?:compensation|pay)|not\s+(?:eligible|paid|compensated)|no\s+additional)|(?:weekends?|late\s+evenings?|extended\s+hours)[^.\n]*(?:expected|required|as\s+needed)|work\s+whatever\s+hours/i,
    explain: () =>
      "Sets the expectation that nights and weekends belong to the job, while labeling those extra hours uncompensated or 'as needed' with no cap or comp time.",
    counter: () =>
      "Standard working hours are 40 hours per week (or agreed schedule). Work beyond those hours requires advance written approval and is compensated at 1.5x the regular hourly rate or credited hour-for-hour as paid time off.",
    why: () => "An unpaid internship-style schedule can quietly become 55+ unpaid hours a week.",
  },
  {
    id: "probation-loophole",
    category: "work_hours",
    severity: "medium",
    priority: 4,
    docTypes: ["offer"],
    pattern: /probation(?:ary)?\s+(?:period)?[^.\n]*/i,
    upgrade: (c) => (/without\s+notice|at\s+any\s+time|extended\s+at/i.test(c.text) ? "medium" : "low"),
    explain: () =>
      "During probation, standard protections or benefits can be watered down — check how long it lasts and whether benefits are delayed.",
    counter: () =>
      "Probation is limited to 30 days and does not waive any statutory protections. Intern/employee benefits begin on the first day of the internship or prorated for its duration.",
    why: () => "Short internships can spend half their term inside a 'probation' with fewer rights.",
  },

  // ASYMMETRIC TERMINATION
  {
    id: "termination-at-will",
    category: "notice_period",
    severity: "medium",
    priority: 5,
    pattern: /(?:terminate|termination)[^.\n]*(?:at\s+any\s+time|without\s+(?:prior\s+)?notice|for\s+any\s+reason\s+or\s+no\s+reason)/i,
    explain: () =>
      "They can end the agreement on the spot without warning — check that you have matching flexibility, or that paid commitments (like a fixed term of pay) are protected.",
    counter: () =>
      "Termination for convenience by either party requires 14 days' written notice (30 days for fixed-term residential leases). If Company terminates an intern or freelancer without cause mid-project, accrued fees and a minimum of 2 weeks' stipend for scheduled time are still payable.",
    why: () => "You could relocate, turn down other offers, and lose the placement in week one.",
  },
];

const ALIAS_MAP: Record<string, CategoryKey> = {
  "auto-renewal": "auto_renewal",
  auto_renewal: "auto_renewal",
  "auto renewal": "auto_renewal",
  "notice period": "notice_period",
  notice_period: "notice_period",
  "penalty fees": "penalty_fees",
  penalty_fees: "penalty_fees",
  "penalties": "penalty_fees",
  "ip assignment": "ip_assignment",
  ip_assignment: "ip_assignment",
  "intellectual property": "ip_assignment",
  "non-compete": "non_compete",
  "non-compete & exclusivity": "non_compete",
  non_compete: "non_compete",
  liability: "liability",
  "liability & indemnity": "liability",
  liability_indemnity: "liability",
  "deposits & move-in fees": "deposits",
  deposits: "deposits",
  deposits_fees: "deposits",
  "unilateral changes": "unilateral",
  unilateral: "unilateral",
  "privacy & access": "privacy_entry",
  "privacy & entry": "privacy_entry",
  privacy_entry: "privacy_entry",
  "pay, bonus & clawbacks": "compensation",
  "pay & clawbacks": "compensation",
  compensation: "compensation",
  "hours, overtime & probation": "work_hours",
  "hours & probation": "work_hours",
  work_hours: "work_hours",
  "arbitration & waivers": "rights_waiver",
  "arbitration & rights waiver": "rights_waiver",
  rights_waiver: "rights_waiver",
};

export function normalizeCategory(raw: unknown): CategoryKey {
  if (typeof raw !== "string") return "unilateral";
  const key = raw.toLowerCase().trim().replace(/\s+/g, " ");
  return ALIAS_MAP[key] ?? (ALIAS_MAP[key.replace(/\s+/g, "_")] as CategoryKey) ?? "unilateral";
}

/** Picks verbatim sentence-ish slice containing [matchStart, matchEnd) from text */
export function quoteAround(text: string, matchStart: number, matchEnd: number, maxLen = 380): string {
  // Start at sentence or paragraph boundary before match (within 150 chars)
  let start = Math.max(0, matchStart - 70);
  const backWindow = text.slice(Math.max(0, matchStart - 170), matchStart);
  const sentBreak = Math.max(backWindow.lastIndexOf(". "), backWindow.lastIndexOf(".\n"), backWindow.lastIndexOf("? "), backWindow.lastIndexOf("! "));
  if (sentBreak >= 0) {
    start = Math.max(0, matchStart - 170) + sentBreak + 2;
  } else {
    const nl = backWindow.lastIndexOf("\n");
    if (nl >= 0) start = Math.max(0, matchStart - 170) + nl + 1;
  }
  while (start < matchStart && /\s/.test(text[start])) start++;
  const subPrefix = text.slice(start, Math.min(start + 6, matchStart)).match(/^(?:\([a-z0-9]+\)|•|[-–])\s+/i);
  if (subPrefix) start += subPrefix[0].length;

  // End at the first period ending this sentence (or bounded lookahead)
  let end = Math.min(text.length, matchEnd + 150);
  const after = text.slice(matchEnd, Math.min(text.length, matchEnd + 260));
  const periodIdx = after.search(/\.(?=\s|$)/);
  if (periodIdx >= 0 && periodIdx < 190) {
    end = matchEnd + periodIdx + 1;
  } else {
    const nlIdx = after.indexOf("\n\n");
    if (nlIdx >= 0 && nlIdx < 160) end = matchEnd + nlIdx;
  }

  let raw = text.slice(start, end).trim();
  if (raw.length > maxLen) {
    raw = raw.slice(Math.max(0, raw.length - maxLen)).trimStart();
  }
  return raw;
}

export function analyzeWithRules(chunks: Chunk[], docType: DocType): AuditClause[] {
  const found: {
    chunk: Chunk;
    rule: Rule;
    quote: string;
    ctx: Ctx;
    qStart: number;
    qEnd: number;
  }[] = [];

  for (const chunk of chunks) {
    const matches: { rule: Rule; qStart: number; qEnd: number; score: number }[] = [];

    for (const rule of RULES) {
      if (rule.docTypes && !rule.docTypes.includes(docType)) continue;
      // Smart context guard: entry rule only on premises, penalty-fee lease rules on leases unless words present
      if (rule.id === "landlord-entry" && !isLeaseLike(chunk.text)) continue;
      if ((rule.id === "holdover" || rule.id === "deposit-deductions") && docType !== "lease" && !isLeaseLike(chunk.text)) continue;

      const re = new RegExp(rule.pattern.source, rule.pattern.flags.includes("i") ? "i" : "");
      const m = re.exec(chunk.text);
      if (!m) continue;

      const qStartIdx = m.index;
      const qEndIdx = m.index + m[0].length;
      const quote = quoteAround(chunk.text, qStartIdx, qEndIdx);
      if (quote.length < 28) continue;
      const qs = chunk.text.indexOf(quote);
      const qe = qs + quote.length;
      const ctx = extractCtx(chunk.text.slice(Math.max(0, qs - 80), Math.min(chunk.text.length, qe + 180)), docType);

      // Avoid duplicate overlapping hits on generic deposit-notice mentions unless strong
      let sev = rule.upgrade ? rule.upgrade(ctx) ?? rule.severity : rule.severity;
      if (rule.id === "deposit-deductions" && sev === "low" && ctx.days && ctx.days <= 21) {
        // Short, clean deposit returns with receipts are normal — skip flagging unless bad words present
        if (/receipt|itemiz|normal\s+wear/i.test(chunk.text)) continue;
      }
      const score = pointsFor(rule.category, sev) + rule.priority;
      matches.push({ rule, qStart: qs, qEnd: qe, score });
    }

    matches.sort((a, b) => b.score - a.score);
    const chosen: typeof matches = [];
    for (const m of matches) {
      const overlaps = chosen.some((c) => Math.min(c.qEnd, m.qEnd) - Math.max(c.qStart, m.qStart) > 35);
      if (overlaps) continue;
      // For pure notice method + long notice overlaps we already deduped by span
      chosen.push(m);
      if (chosen.length >= 4) break;
    }

    for (const c of chosen) {
      const ctx = extractCtx(chunk.text, docType);
      const sev = c.rule.upgrade ? c.rule.upgrade(ctx) ?? c.rule.severity : c.rule.severity;
      found.push({
        chunk,
        rule: { ...c.rule, severity: sev },
        quote: chunk.text.slice(c.qStart, c.qEnd),
        ctx,
        qStart: c.qStart,
        qEnd: c.qEnd,
      });
    }
  }

  // Sort high-signal first if huge docs, cap at 32 while keeping diversity of categories
  const sorted = found.sort((a, b) => {
    const pa = pointsFor(a.rule.category, a.rule.severity);
    const pb = pointsFor(b.rule.category, b.rule.severity);
    return pb - pa || b.rule.priority - a.rule.priority;
  });
  const capped = sorted.slice(0, 32).sort((a, b) => a.chunk.index - b.chunk.index);

  return capped.map((item, idx) => ({
    id: `c${idx + 1}`,
    category: item.rule.category,
    category_label: CATEGORIES[item.rule.category].label,
    severity: item.rule.severity,
    exact_quote: item.quote,
    plain_english: item.rule.explain(item.ctx),
    suggested_counter_edit: item.rule.counter(item.ctx),
    page: item.chunk.page,
    section: item.chunk.section.replace(" (cont.)", ""),
    points: pointsFor(item.rule.category, item.rule.severity),
    why_it_matters: item.rule.why(item.ctx),
  }));
}
