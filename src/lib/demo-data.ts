import type { CategoryKey, Severity } from "./types";

export interface CuratedSpec {
  section: number;
  category: CategoryKey;
  severity: Severity;
  start: string;
  end: string;
  plain_english: string;
  suggested_counter_edit: string;
  why_it_matters: string;
}

export interface DemoDefinition {
  kind: "lease" | "offer" | "meridian" | "helios";
  title: string;
  fileName: string;
  docType: "lease" | "offer";
  curated?: CuratedSpec[];
  pages: string[];
  cleanNote?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. MAPLE COURT LEASE — deterministic Risk Score 68
// 3 high (34 pts) + 4 medium (24 pts) + 4 low (10 pts) = 68
// ─────────────────────────────────────────────────────────────────────────────
export const LEASE_PAGES: string[] = [
  `MAPLE COURT APARTMENTS
RESIDENTIAL LEASE AGREEMENT

Tenant: Daniel Mercer
Email: daniel.mercer@mailbox.test   Phone: (312) 555-0194
Landlord: Clara Bennett
Landlord Mailing Address: 55 Harbor Street, Suite 200
Premises: 1428 Birchwood Avenue, Unit 4C

1. PREMISES AND PARTIES
Landlord agrees to lease to Tenant the residential apartment located at 1428 Birchwood Avenue, Unit 4C, together with one assigned parking space in the rear lot, for use solely as a private residence.

2. INITIAL TERM
The initial lease term shall begin on September 1, 2025 and end at 11:59 PM on August 31, 2026. Possession will be delivered on the first day of the Term.

3. RENEWAL AND EXTENSION
This Lease shall automatically renew for an additional twelve (12)-month term at the then-prevailing market rental rate unless Tenant provides written notice of non-renewal at least sixty (60) days before the expiration of the current Term. Rent during a renewal term shall be no less than six percent (6%) above the prior rent.`,

  `4. MONTHLY RENT
Base monthly rent is $1,850.00, due in full on the first day of each calendar month to Maple Court Property Management. Rent payments received on or before the first business day of the month are considered timely.

5. SECURITY DEPOSIT
Tenant shall pay a security deposit of $2,600.00 prior to move-in. Notwithstanding anything to the contrary, $850.00 of said deposit shall constitute a non-refundable redecorating reserve and shall be retained by Landlord upon surrender of the Premises regardless of the cleanliness or condition of the apartment.

6. UTILITIES AND SERVICES
Tenant shall pay for electricity, gas, and internet service in Tenant's name. Landlord shall provide water, sewer, and trash collection as part of the base rent. Common-area electricity is included at no additional charge.`,

  `7. EARLY TERMINATION AND LIQUIDATED DAMAGES
In the event Tenant vacates or terminates this Lease prior to the scheduled expiration date for any reason, Tenant shall pay to Landlord three (3) full months of base rent ($5,550.00) as liquidated damages, plus a non-refundable reletting administration fee of $295.00, in addition to any unpaid rent through the date of surrender.

8. LATE PAYMENT CHARGES
If rent is not received by 11:59 PM on the third calendar day of the month, a late charge of $75.00 shall be assessed immediately.

9. LANDLORD'S RIGHT OF ENTRY
Landlord, its agents, contractors, or prospective buyers may enter the Premises upon twelve (12) hours' notice to Tenant for the purpose of inspections, routine maintenance, repairs, appraisals, or showing the apartment to prospective tenants, purchasers, or lenders, including on Saturdays between 9:00 AM and 7:00 PM.

10. MAINTENANCE REQUESTS
Routine maintenance requests should be submitted through the resident portal. Landlord shall use reasonable efforts to address non-emergency plumbing, heating, or appliance repairs within five business days. Emergency heat and water shutoffs are handled by on-call maintenance around the clock.`,

  `11. SNOW, ICE, AND OUTDOOR CARE
Tenant shall assume responsibility for shoveling and applying ice melt to the front walkway adjoining Unit 4C within two (2) hours of snowfall, including periods when Tenant is traveling or away from the Premises overnight.

12. UTILITIES ALLOCATION AND FEES
Tenant agrees to pay utility billing and convenience surcharges assessed under Landlord's current utility billing schedule as published from time to time. Tenant shall not hold Landlord responsible for temporary interruptions of cable or internet service outside Landlord's reasonable control.

13. RULES AND ADDITIONAL CHARGES
Landlord reserves the right to modify house rules, parking charges, pet fees, and utility allocation fees upon fifteen (15) days' written notice at any time during the Term. Continued occupancy of the Premises after such notice shall constitute Tenant's acceptance of the modified rules and charges.

14. HOME OCCUPATIONS
Tenant shall not operate any business, trade, or professional service from the Premises, and this prohibition expressly includes remote freelance consulting, software development for outside clients, and any work from which business records or client data are stored inside the apartment.`,

  `15. MOVE-OUT NOTICE
Tenant must provide written notice of intent to vacate at least sixty (60) days prior to the end of the Term or desired move-out date. If Tenant fails to provide full sixty (60) days' notice, Tenant remains liable for rent covering the full sixty-day period.

16. COURTESY REMINDERS
Landlord may send a courtesy lease-expiration reminder by mail approximately ninety (90) days before the end of the Term. Failure to receive or read such courtesy reminder shall not excuse Tenant from complying with all notice deadlines.

17. NOTICE PROCEDURES
All formal notices under this Lease must be delivered by certified mail, return receipt requested, or hand-delivered in person to Landlord's management office during weekday business hours. Notices sent by email, text message, or through the online tenant portal shall not constitute valid legal notice.

18. PEST MANAGEMENT SCHEDULE
Quarterly preventative pest-control treatments are performed on the second Wednesday of January, April, July, and October. Notification of entry time will be posted on the common lobby bulletin board forty-eight (48) hours in advance.

19. BINDING ARBITRATION AND JURY WAIVER
Any dispute, claim, or controversy arising out of or relating to this Lease or the Premises shall be resolved exclusively by binding arbitration in Harlan County, one hundred twenty (120) miles from the Premises. Both parties waive any right to trial by jury and waive access to small claims court. Filing and arbitrator fees shall be split equally between Landlord and Tenant, currently estimated at $1,400.00 per side.

20. QUIET ENJOYMENT AND GOVERNING LAW
Landlord warrants that Tenant shall peaceably and quietly hold and enjoy the Premises during the Term so long as Tenant complies with the terms of this Lease. This Lease shall be governed by the laws of the state where the Premises are located.

SIGNATURES
Landlord Signature: Clara Bennett
Tenant Signature: Daniel Mercer
Emergency Contact Phone: (773) 555-0162`,
];

export const LEASE_CURATED: CuratedSpec[] = [
  {
    section: 3,
    category: "auto_renewal",
    severity: "medium",
    start: "This Lease shall automatically renew",
    end: "six percent (6%) above the prior rent.",
    plain_english:
      "Miss a narrow 60-day cancellation window and you're locked into another full year — with rent automatically raised at least 6%, not just rolled month-to-month.",
    suggested_counter_edit:
      "At expiration of the Initial Term, this Lease shall convert to a month-to-month tenancy on the same terms, terminable by either party on thirty (30) days' written notice. Any renewal for a fixed 12-month term requires both parties' signed written agreement. Notice of non-renewal may be given thirty (30) days before expiration.",
    why_it_matters: "Missing one date can cost you 12 months of commitments or a 6%+ rent jump.",
  },
  {
    section: 5,
    category: "deposits",
    severity: "high",
    start: "Notwithstanding anything to the contrary,",
    end: "condition of the apartment.",
    plain_english:
      "$850 of your $2,600 'security deposit' is secretly a non-refundable fee. You never get that $850 back, even if you scrub the place from top to bottom on move-out.",
    suggested_counter_edit:
      "Tenant shall pay a refundable security deposit of $2,600.00. No portion of the security deposit is non-refundable. Deductions shall be limited to documented unpaid rent and damage beyond normal wear and tear, supported by an itemized statement and dated receipts delivered within twenty-one (21) days of move-out.",
    why_it_matters: "That single paragraph quietly takes $850 of your money upfront.",
  },
  {
    section: 7,
    category: "penalty_fees",
    severity: "high",
    start: "In the event Tenant vacates",
    end: "date of surrender.",
    plain_english:
      "Leaving early — even because you got a job in another city — costs 3 months' rent ($5,550) PLUS a $295 reletting fee, on top of rent already owed until move-out. A $5,845+ penalty is far above typical market terms.",
    suggested_counter_edit:
      "Tenant may terminate this Lease early by giving at least thirty (30) days' written notice and paying a one-time early termination fee equal to one (1) month's base rent ($1,850.00), provided the Premises are returned clean and in good condition. Payment of this fee satisfies all early-termination damages, with no additional reletting or unamortized costs charged.",
    why_it_matters: "$5,845+ in penalties for moving before Aug 31.",
  },
  {
    section: 9,
    category: "privacy_entry",
    severity: "medium",
    start: "Landlord, its agents, contractors,",
    end: "9:00 AM and 7:00 PM.",
    plain_english:
      "They only have to give 12 hours' notice to walk in for inspections, maintenance, or showings — and can do it on Saturdays. Showings to buyers aren't an emergency.",
    suggested_counter_edit:
      "Landlord may enter the Premises on at least twenty-four (24) hours' prior written notice delivered directly to Tenant, during reasonable hours of 9:00 AM to 6:00 PM Monday through Saturday, and only for legitimate repairs, inspections, or showings scheduled on reasonable frequency. Only immediate emergencies threatening life or property permit entry without notice.",
    why_it_matters: "Half a day's notice isn't much privacy in your own home.",
  },
  {
    section: 11,
    category: "liability",
    severity: "low",
    start: "Tenant shall assume responsibility",
    end: "away from the Premises overnight.",
    plain_english:
      "You're on the hook for clearing a 2-hour snow deadline even when you're out of town — and local slip-and-fall complaints often trace straight back to that promise.",
    suggested_counter_edit:
      "Tenant shall make reasonable efforts to clear snow and ice from the adjoining walkway when present at the Premises within twelve (12) hours after snowfall ends. Landlord shall be responsible for clearing during extended absences reported by Tenant and remains responsible for common sidewalks.",
    why_it_matters: "Small clause, annoying liability while you travel.",
  },
  {
    section: 13,
    category: "unilateral",
    severity: "medium",
    start: "Landlord reserves the right to modify",
    end: "modified rules and charges.",
    plain_english:
      "Rent itself is 'fixed,' but they can raise parking charges, pet fees, and utility fees — and change rules — mid-lease on just 15 days' notice. Simply not moving out counts as saying yes.",
    suggested_counter_edit:
      "Monetary charges, parking fees, pet fees, and utility allocations established for the Term shall remain fixed for the duration of the Lease. Non-monetary house rules may be updated only for health, safety, or legal compliance on thirty (30) days' written notice and shall not unreasonably restrict quiet enjoyment.",
    why_it_matters: "Your 'fixed rent' can creep up through side fees.",
  },
  {
    section: 14,
    category: "non_compete",
    severity: "low",
    start: "Tenant shall not operate any business",
    end: "stored inside the apartment.",
    plain_english:
      "Read literally, this bans you from doing freelance coding or consulting from your own laptop on your couch — even with zero clients ever visiting.",
    suggested_counter_edit:
      "Tenant may engage in lawful remote work, freelance services, and home-office business activities that do not involve regular visits from outside clients, exterior signage, or storage of hazardous materials, in compliance with local law.",
    why_it_matters: "Freelancers and remote students technically violate this every day.",
  },
  {
    section: 15,
    category: "notice_period",
    severity: "medium",
    start: "Tenant must provide written notice",
    end: "sixty-day period.",
    plain_english:
      "You have to give 60 days' notice to move out instead of the standard 30 — and being even slightly late means paying rent for two more months.",
    suggested_counter_edit:
      "Either party may terminate or decline to renew this tenancy by providing at least thirty (30) days' prior written notice. Prorated rent shall apply only for days of actual occupancy after expiration of a valid notice period.",
    why_it_matters: "Two months' notice plus certified-mail rules is a classic double trap.",
  },
  {
    section: 17,
    category: "notice_period",
    severity: "low",
    start: "Notices sent by email,",
    end: "valid legal notice.",
    plain_english:
      "Your email notice doesn't count — even if they read it and reply. Only certified mail or walking into their office Mon–Fri 9–5 works.",
    suggested_counter_edit:
      "Written notice is valid when delivered by email to the designated landlord email address, submitted through the resident portal with timestamped confirmation, sent by first-class or certified mail, or hand-delivered.",
    why_it_matters: "An email you think worked can legally vanish.",
  },
  {
    section: 18,
    category: "privacy_entry",
    severity: "low",
    start: "Notification of entry time",
    end: "forty-eight (48) hours in advance.",
    plain_english:
      "They post notice on a shared lobby corkboard — which you might not walk past for days — and enter on that basis.",
    suggested_counter_edit:
      "Pest-prevention notices shall be delivered directly to each affected Tenant by email or door tag at least forty-eight (48) hours in advance, stating the specific 2-hour entry window for that unit.",
    why_it_matters: "Lobby bulletins are easy to miss.",
  },
  {
    section: 19,
    category: "rights_waiver",
    severity: "high",
    start: "Any dispute, claim, or controversy",
    end: "$1,400.00 per side.",
    plain_english:
      "Sue them and you give up a jury trial AND small-claims court, must travel 120 miles to Harlan County, and pay roughly $1,400 up front in arbitration fees — more than many deposit disputes are worth.",
    suggested_counter_edit:
      "Disputes shall first be addressed through good-faith negotiation. Either party retains the right to bring individual claims in small claims court in the county where the Premises are located. Any agreed arbitration shall take place within 25 miles of the Premises, with arbitrator and filing fees paid by Landlord to the maximum extent permitted by law, and no statutory tenant remedies are waived.",
    why_it_matters: "Chasing back $850 in court would cost ~$1,400 just to file.",
  },
];

// Reorder curated slightly? Score is computed over all 12 items above! Check count below via script.
export const LEASE_DEMO_SPEC: Omit<DemoDefinition, "curated"> = {
  kind: "lease",
  title: "Maple Court Residential Lease",
  fileName: "Maple_Court_Lease_2025.pdf",
  docType: "lease",
  pages: LEASE_PAGES,
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. KESTREL SYSTEMS INTERNSHIP OFFER — risky showcase (curated)
// ─────────────────────────────────────────────────────────────────────────────
export const OFFER_PAGES: string[] = [
  `KESTREL SYSTEMS, INC.
SUMMER PRODUCT ENGINEERING INTERNSHIP — OFFER LETTER

Candidate: Maya Chen
Email: maya.chen@campusmail.test   Phone: (415) 555-0137
Home Address: 920 Valencia Street, Apt 12

1. POSITION AND DATES
We are pleased to offer Maya Chen the position of Software Engineering Intern on our Infrastructure Experience team. The internship will run from June 1, 2026 through August 21, 2026 at our Riverfront campus.

2. STIPEND AND COMPENSATION
The intern stipend is $2,900 bi-weekly (gross) for an expected forty (40)-hour workweek. You will also receive a one-time $6,500 relocation and signing bonus, paid with your first paycheck (subject to applicable tax withholding).

3. IP ASSIGNMENT AND INVENTIONS
As a condition of this internship, you agree that all inventions, software, designs, models, documentation, and other works conceived, authored, or developed by you during the internship — whether during business hours or on personal time, and whether using Company equipment or personal devices — shall be the sole and exclusive property of Company and are hereby irrevocably assigned to Company, together with all moral rights.`,

  `4. PRIOR WORK DISCLOSURE
You must attach a complete list of all source code, applications, libraries, or side projects you have written or contributed to during the past three (3) years prior to your start date. You grant Company a perpetual, royalty-free, worldwide license to use, modify, and sublicense any personal project that cannot be assigned or that you omit from that list.

5. NON-COMPETITION AND RESTRICTIONS
For a period of twelve (12) months following the conclusion of your internship (whether completed, terminated, or rescinded), you agree not to accept employment, internship, contract, or advisory work with any business that develops software, cloud services, data analytics, or artificial intelligence products that compete with or are similar to Company's current or planned offerings.`,

  `6. SIGNING BONUS REPAYMENT
If your internship ends prior to August 21, 2026 for any reason other than completion by Company, or if you do not accept a full-time return offer from Company at the conclusion of the internship, you agree to repay 100% of the gross $6,500 signing and relocation bonus within thirty (30) days of the final day of your internship.

7. WORK HOURS AND OVERTIME
Interns are classified as salaried-stipend interns and are not eligible for overtime pay. Given the intensity of our summer roadmap, interns are expected to be available during release crunches, including evenings and weekends, without additional compensation or compensatory time off.

8. DEVICE AND MONITORING POLICY
Company-issued laptops are provided only for full-time conversion candidates after week six. Before week six, interns who work remotely or use personal machines must enroll their personal computer in Company's mobile device management (MDM) profile, permitting installation of software and periodic monitoring of device activity.`,

  `9. NOTICE AND TERMINATION
Company may terminate this internship at any time, effective immediately, without prior notice or severance of any kind. Intern may terminate this agreement only by providing three (3) weeks' prior written notice to the internship coordinator.

10. RELOCATION OF ASSIGNMENT
Company reserves the right to change your assigned team, project scope, work location (including relocation from Riverfront to our Hillsboro office), and reporting structure at any time upon five (5) days' written notice, and stipend levels remain subject to adjustment if project scope changes.

11. LIABILITY FOR WORK PRODUCT
Intern shall indemnify and hold harmless Company, its officers, and its clients from and against all claims, liabilities, costs, and expenses (including reasonable attorneys' fees) arising out of any error, bug, or omission in code or designs authored by Intern in the course of the internship.`,

  `12. DISPUTE RESOLUTION
Any dispute arising out of or relating to this internship or offer shall be resolved by final and binding individual arbitration administered under the rules of the Commercial Arbitration Institute in a location designated by Company, and the parties waive any right to a trial by jury.

13. CONFIDENTIALITY AND PUBLICITY
During and after the internship, you shall not publicly disclose the terms of your compensation or stipend, nor make statements that may reasonably be viewed as damaging to the professional reputation of Company.

14. BENEFITS AND SUPPORT
Interns receive access to company-provided lunch five days a week, a commuter pass stipend of $50 per month, and mentorship pairing with a senior engineer. Housing is not directly provided, though a relocation coordinator can share neighborhood guides.

15. ACCEPTANCE
To accept this offer, please sign and return a copy by April 15, 2026. Your employment remains at-will and is contingent upon verification of university enrollment and satisfactory completion of a standard background check.

Candidate Signature: Maya Chen
Company Representative: Evan Brooks, Head of Talent`,
];

export const OFFER_CURATED: CuratedSpec[] = [
  {
    section: 3,
    category: "ip_assignment",
    severity: "high",
    start: "As a condition of this internship,",
    end: "all moral rights.",
    plain_english:
      "They claim EVERYTHING you build or invent during those 12 weeks — even your own weekend side project on your own laptop at 2 a.m. — plus your moral rights as its creator.",
    suggested_counter_edit:
      "Company shall own inventions and software specifically created by Intern within the scope of assigned internship projects during scheduled working hours using Company resources. Intern retains sole ownership of all personal projects, open-source contributions, and side creations developed outside working hours on personal equipment without using Company confidential information.",
    why_it_matters: "Your side project or portfolio app could legally become theirs.",
  },
  {
    section: 4,
    category: "ip_assignment",
    severity: "low",
    start: "You must attach a complete list",
    end: "from that list.",
    plain_english:
      "You have to list 3 years of old code and school projects, and anything you forget to list gets licensed to them for free, forever. Oddly, omitting is worse than including.",
    suggested_counter_edit:
      "Replace with a narrow non-assertion schedule: prior open-source and academic projects listed by Intern remain exclusively owned by Intern. Company acquires no license to pre-existing or independent projects merely because they were created by Intern.",
    why_it_matters: "Forgetting an old college repo gives them a free license to it.",
  },
  {
    section: 5,
    category: "non_compete",
    severity: "high",
    start: "For a period of twelve (12) months",
    end: "planned offerings.",
    plain_english:
      "For a full year after a 12-week internship, you can't work for almost ANY software, cloud, data, or AI company — even as a brand-new grad. That covers most of tech.",
    suggested_counter_edit:
      "No post-internship non-compete restriction applies. Intern remains bound only by standard confidentiality obligations regarding specific non-public trade secrets learned during the internship, without restriction on future employment or graduate recruiting.",
    why_it_matters: "Blocks your next internship and new-grad job search for 12 months.",
  },
  {
    section: 6,
    category: "compensation",
    severity: "high",
    start: "If your internship ends",
    end: "final day of your internship.",
    plain_english:
      "That shiny $6,500 bonus has a huge string: decline their full-time offer — or leave for a better role — and you owe back 100% of the gross amount ($6,500, even though taxes already took ~$1,800!).",
    suggested_counter_edit:
      "The $6,500 signing bonus is not contingent on accepting future full-time employment. If offered and accepted, bonus repayment for voluntary resignation from a subsequent full-time role shall apply only within six (6) months of full-time start date, prorated monthly from month four, measured on the net after-tax amount received, and never triggered by termination without cause or an internship ending early.",
    why_it_matters: "Turns a $6,500 'bonus' into a $6,500 debt on a $4,700 net payout.",
  },
  {
    section: 7,
    category: "work_hours",
    severity: "high",
    start: "Interns are classified as salaried-stipend interns",
    end: "compensatory time off.",
    plain_english:
      "'Salaried-stipend' is used here to dodge overtime, while expecting evenings and weekend crunches on top of your 40 hours. College interns on stipends are often still legally owed overtime — check local law.",
    suggested_counter_edit:
      "Intern's standard schedule is 40 hours per week, Monday through Friday. Work beyond 40 hours requires advance written approval from the internship manager and is compensated at one and one-half (1.5x) times the hourly equivalent rate or credited as paid time off at intern's election, consistent with applicable wage and hour laws.",
    why_it_matters: "50-hour weeks at a fixed stipend can push real hourly pay way below minimum wage.",
  },
  {
    section: 8,
    category: "privacy_entry",
    severity: "medium",
    start: "Before week six, interns who work remotely",
    end: "monitoring of device activity.",
    plain_english:
      "If you use your own laptop for the first six weeks (because they don't lend interns one until then), you must let them install device-management software and monitor your personal computer.",
    suggested_counter_edit:
      "Company will provide a Company-owned and Company-managed laptop to every intern starting on day one. No personal device enrollment in mobile device management or monitoring software will be required as a condition of internship participation.",
    why_it_matters: "Your personal photos, messages, and browser sessions share a monitored machine.",
  },
  {
    section: 9,
    category: "notice_period",
    severity: "medium",
    start: "Company may terminate this internship",
    end: "internship coordinator.",
    plain_english:
      "They can fire you on the spot with zero notice, but you have to give 3 weeks' notice — longer than many internships' remaining runway.",
    suggested_counter_edit:
      "Either party may end the internship by providing five (5) business days' prior written notice, except immediate termination for documented gross misconduct. Intern stipends accrued through the final day worked shall be paid in full.",
    why_it_matters: "One-sided notice is very asymmetric when you relocated for 12 weeks.",
  },
  {
    section: 10,
    category: "unilateral",
    severity: "medium",
    start: "Company reserves the right to change",
    end: "project scope changes.",
    plain_english:
      "On 5 days' notice they can move you to another office (hundreds of miles away!) or shuffle your project, and even adjust stipend levels if scope changes.",
    suggested_counter_edit:
      "Work location is fixed at the Riverfront campus and project placement is agreed in writing prior to start. Any change to work location, reporting team, or stipend requires Intern's written consent, and relocation for any company-requested transfer shall be at Company's expense without reduction in stipend.",
    why_it_matters: "You might sign for Riverfront and end up asked to commute to Hillsboro.",
  },
  {
    section: 11,
    category: "liability",
    severity: "medium",
    start: "Intern shall indemnify and hold harmless",
    end: "in the course of the internship.",
    plain_english:
      "If you write a bug during your internship that causes a client loss, you personally agree to pay their legal fees and damages. That's backwards — interns are supervised and companies carry insurance for this.",
    suggested_counter_edit:
      "Intern shall not bear personal indemnification liability for work performed in good faith within the scope of assigned duties under Company supervision. Standard company liability coverage applies to supervised internship deliverables except in cases of proven intentional misconduct.",
    why_it_matters: "Writing code means writing occasional bugs — you shouldn't underwrite them personally.",
  },
  {
    section: 12,
    category: "rights_waiver",
    severity: "medium",
    start: "Any dispute arising out of",
    end: "trial by jury.",
    plain_english:
      "Any dispute goes to private binding arbitration at a location they pick — and you waive a jury trial.",
    suggested_counter_edit:
      "Disputes may be brought in small claims or civil court of competent jurisdiction where Intern resides, or by mutual agreement in individual arbitration with fees borne by Company and venue within 50 miles of Intern's home campus.",
    why_it_matters: "Private arbitration away from home tilts costs toward the company.",
  },
  {
    section: 13,
    category: "rights_waiver",
    severity: "medium",
    start: "During and after the internship, you shall not",
    end: "professional reputation of Company.",
    plain_english:
      "They forbid discussing your stipend amount — which labor laws (like the NLRA in the U.S.) generally protect workers doing — and ban statements 'damaging to reputation,' which can chill honest feedback.",
    suggested_counter_edit:
      "Nothing in this agreement restricts Intern from discussing compensation, working conditions, or experiences with peers, mentors, or government agencies, or from making good-faith truthful statements.",
    why_it_matters: "Salary secrecy protects pay inequities — and may be unlawful.",
  },
];

export const OFFER_DEMO_SPEC: Omit<DemoDefinition, "curated"> = {
  kind: "offer",
  title: "Kestrel Systems — Engineering Internship Offer",
  fileName: "Kestrel_Intern_Offer.pdf",
  docType: "offer",
  pages: OFFER_PAGES,
};

// Fix file name neutrality for shared samples (offer is Kestrel to Maya Chen)
export const MERIDIAN_PAGES: string[] = [
  `MERIDIAN CLOUD CORPORATION
SOFTWARE ENGINEERING INTERNSHIP OFFER LETTER

Candidate: Jordan Park
Email: jordan.park@campus.test   Phone: (206) 555-0149

1. ROLE AND DATES
Meridian Cloud is delighted to offer Jordan Park a Software Engineering internship from June 1, 2026 to August 21, 2026, reporting to a dedicated staff mentor on the Developer Platform team. Your internship is structured around a published curriculum and weekly 1:1 mentorship.

2. COMPENSATION AND OVERTIME
Your hourly wage is $42.00 per hour based on a standard forty (40)-hour workweek, Monday through Friday. Any work beyond 40 hours in a workweek requires manager pre-approval and is paid at 1.5x your regular hourly rate.

3. INTELLECTUAL PROPERTY
You will own rights to personal code, side projects, and open-source contributions created entirely on your own time and personal equipment, provided they do not use Meridian confidential information. Meridian retains ownership solely of deliverables created as part of your assigned internship projects.`,

  `4. HOUSING AND STIPEND TIMING
A one-time $3,500 taxable housing stipend is paid 50% on your first paycheck and 50% on your mid-point paycheck to help cover your summer apartment deposit.

5. NO NON-COMPETE
This internship contains no non-compete restriction. You are encouraged to apply to and accept future roles wherever you choose, including with Meridian after graduation.

6. ON-CALL AND RELEASE WINDOWS
During the eight-week internship, you may participate in one supervised shadow on-call rotation alongside your mentor. Interns are never on solo on-call duty. Release windows occur roughly once a month; if a Friday release runs late, you may take a flex half-day on Monday.`,

  `7. FLEXIBLE WORK LOCATION
The internship is based at our Downtown office, with hybrid flexibility of three days in-office and two remote days per week. Should a team workshop require an off-site venue at our partner innovation campus, your manager will notify you five (5) days in advance and provide transit passes.

8. NOTICE AND SCHEDULING CHANGES
We understand academic commitments come first. Either party may conclude the internship with ten (10) business days' written notice. If you must leave before your start date due to a course conflict, please give ten (10) days' notice so we can reassign your summer project.

9. DISPUTE RESOLUTION
Any workplace concern should first be raised with your mentor or People Partner so we can address it informally within ten days. Where a formal process is needed, disputes are subject to individual arbitration, and you may opt out of arbitration by emailing People Operations within thirty (30) days of accepting this offer without affecting your employment.

10. BENEFITS DURING PROBATION
There is no probation period for interns. Free meals, commuter benefits, and access to our learning stipend begin on your first day.

Candidate Signature: Jordan Park
Talent Lead: Priya Raman`,
];

export const MERIDIAN_CURATED: CuratedSpec[] = [
  {
    section: 4,
    category: "compensation",
    severity: "low",
    start: "A one-time $3,500 taxable housing stipend",
    end: "summer apartment deposit.",
    plain_english:
      "The housing stipend is taxable and paid in two halves (the second at the midpoint), so budget for tax withholding and have some cash ready for your first month's rent.",
    suggested_counter_edit:
      "The $3,500 housing stipend is paid in full on Intern's first paycheck. Company may offer an optional tax gross-up estimate sheet so Intern can plan summer rent and deposits.",
    why_it_matters: "Timing matters more than the sticker amount.",
  },
  {
    section: 6,
    category: "work_hours",
    severity: "low",
    start: "Release windows occur roughly once a month;",
    end: "flex half-day on Monday.",
    plain_english:
      "Once a month a release might run late on Friday — mild because they explicitly give you a flex half-day on Monday in exchange.",
    suggested_counter_edit:
      "Add a small clarification that late release support is always voluntary for interns and never exceeds 4 hours past standard end time.",
    why_it_matters: "Mostly fair as written — just track the comp time.",
  },
  {
    section: 7,
    category: "unilateral",
    severity: "low",
    start: "Should a team workshop",
    end: "provide transit passes.",
    plain_english:
      "Hybrid days are clearly stated (3 in office, 2 home), with occasional workshop days 5 miles away — and they pay for transit.",
    suggested_counter_edit:
      "Optional confirmation that hybrid schedule (3 office / 2 remote) remains fixed during internship exam weeks.",
    why_it_matters: "Very mild; standard logistics.",
  },
  {
    section: 8,
    category: "notice_period",
    severity: "low",
    start: "If you must leave before your start date",
    end: "reassign your summer project.",
    plain_english:
      "Asking for 10 business days' heads-up if you withdraw before day one is reasonable and mutual — just know what to email if your class schedule changes.",
    suggested_counter_edit:
      "Notice may be delivered by email directly to the Talent Lead.",
    why_it_matters: "Short, mutual, and mostly a courtesy.",
  },
  {
    section: 9,
    category: "rights_waiver",
    severity: "low",
    start: "disputes are subject to individual arbitration,",
    end: "affecting your employment.",
    plain_english:
      "There is an arbitration clause — a real watch item — but unusually, they give you a clean 30-day opt-out by email without retaliation.",
    suggested_counter_edit:
      "Set a personal reminder for 14 days after signing so you can opt out of arbitration via the stated email if you prefer keeping court access.",
    why_it_matters: "The opt-out window is valuable — put it on your calendar.",
  },
];

export const MERIDIAN_DEMO_SPEC: Omit<DemoDefinition, "curated"> = {
  kind: "meridian",
  title: "Meridian Cloud — Software Internship Offer",
  fileName: "Meridian_SWE_Intern_Offer.pdf",
  docType: "offer",
  pages: MERIDIAN_PAGES,
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. HELIOS AI NEW-GRAD OFFER — analyzed live by rules engine
// ─────────────────────────────────────────────────────────────────────────────
export const HELIOS_PAGES: string[] = [
  `HELIOS AI LABS — NEW GRADUATE SOFTWARE ENGINEER OFFER

Candidate: Alex Rivera
Email: alex.rivera@postgrad.test
Address: 77 Fulton Street, Apt 8B

1. ROLE AND BASE SALARY
We are excited to offer you a full-time position as Software Engineer I in our Applied Intelligence group starting September 8, 2026. Your starting annual base salary will be $118,000, paid semi-monthly. You will also receive a $15,000 signing bonus payable in your second paycheck.

2. INTELLECTUAL PROPERTY ASSIGNMENT
You hereby assign to Company all inventions, software, algorithms, models, and discoveries conceived or reduced to practice by you during your employment or during the one-year period following termination that relate to Company's business or prospective products, whether created on Company time or on your own time and equipment.

3. SIGNING BONUS CLAWBACK
If you resign or your employment terminates for any reason within eighteen (18) months of your start date, you must repay 100% of your $15,000 signing bonus (less only income tax withheld at the minimum statutory rate) within forty-five (45) days.

4. NON-SOLICITATION AND EXCLUSIVITY
For twelve (12) months following your separation from Company, you shall not solicit or recruit any employee of Company. During your employment you shall render exclusive services to Company and shall not perform any outside software development or consulting work without written approval from the CEO.`,

  `5. PROBATION AND BENEFITS
Your employment will include a six (6)-month probationary period during which health insurance contributions, equity vesting eligibility, and paid vacation accrual are deferred, and employment may be terminated without notice.

6. WORKING HOURS
Standard business hours are Monday through Friday, 10:00 AM to 6:00 PM. Because we are building frontier models, employees are expected to work whatever hours are reasonably needed to meet milestone deadlines, and exempt salaried staff are not paid overtime.

7. DISPUTE RESOLUTION
Both parties agree that all claims arising from employment, including statutory wage claims, shall be submitted to binding arbitration on an individual basis in the state where Company's headquarters is located, and each party waives jury trial and class action participation.

8. BONUS DISCRETION
In addition to base salary, you may be considered for an annual performance bonus in the sole discretion of the Compensation Committee; discretionary bonus amounts are not guaranteed and depend on overall company performance.

9. ACCEPTANCE AND AT-WILL STATUS
This offer is contingent upon a satisfactory background check and proof of work authorization. Employment with Helios AI is at-will, which means either you or the Company may terminate the employment relationship at any time, with or without cause or notice.`,
];
