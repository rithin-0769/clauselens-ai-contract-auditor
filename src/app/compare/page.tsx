import type { Metadata } from "next";
import CompareStudio from "@/components/compare/CompareStudio";
import { buildSampleReport, runAuditPipeline } from "@/lib/audit-pipeline";
import { HELIOS_PAGES } from "@/lib/demo-data";

export const metadata: Metadata = {
  title: "Compare Two Job Offers — ClauseLens",
  description:
    "Compare internship and job offers side-by-side: Risk Score gauges, risk radar overlay, and term-by-term exact quotes with negotiation drafts.",
};

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const kess = buildSampleReport("offer");
  const meridian = buildSampleReport("meridian");
  const helios = await runAuditPipeline({
    pages: HELIOS_PAGES,
    docType: "offer",
    fileName: "Helios_AI_NewGrad_Offer.pdf",
    title: "Helios AI — New Grad SWE Offer",
    disableLLM: true,
  });

  return <CompareStudio presets={[kess, meridian, helios]} />;
}
