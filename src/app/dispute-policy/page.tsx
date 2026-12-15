import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Dispute policy" };

export default function DisputePolicyPage() {
  return <InfoPage eyebrow="Fair resolution" title="Dispute policy" paragraphs={[
    "A future dispute process will give buyers and sellers a documented way to provide relevant evidence and receive a reasoned decision.",
    "Dispute resolution and fund release are not operational on this site. No funds are collected or held, and the platform does not claim that a bank account is legally approved escrow.",
    "The final policy depends on provider approval, safeguarded funds arrangements and legal review in Nigeria."
  ]} />;
}
