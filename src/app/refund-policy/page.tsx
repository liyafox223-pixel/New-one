import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundPolicyPage() {
  return <InfoPage eyebrow="Orders" title="Refund policy" paragraphs={[
    "Refund eligibility depends on the order facts, applicable law, the published listing and the rules of the approved payment provider.",
    "JaraGramNET has not enabled payment collection or automated refunds. No payment should be made through this development site, and no refund promise is made until a compliant payment and dispute process has been approved.",
    "This draft requires review by qualified Nigerian counsel and the chosen payment provider before commercial use."
  ]} />;
}
