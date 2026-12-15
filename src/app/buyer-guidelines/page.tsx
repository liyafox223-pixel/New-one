import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Buyer guidelines" };

export default function BuyerGuidelinesPage() {
  return <InfoPage eyebrow="Buy thoughtfully" title="Buyer guidelines" paragraphs={[
    "Read the full listing and ask questions before making a decision. Consider whether the proposed transfer is permitted by the relevant platform and applicable law.",
    "Keep seller conversations in the marketplace chat. Contact information and external links are blocked; image and voice-note attachments remain private until reviewed by a moderator.",
    "Do not share passwords, one-time codes or payment information through unverified channels. Use only a payment flow that is clearly identified and approved by the platform.",
    "Guest checkout, payment processing, order tracking and dispute resolution are not enabled in this development version."
  ]} />;
}
