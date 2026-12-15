import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return <InfoPage eyebrow="Marketplace policies" title="Terms and conditions" paragraphs={[
    "JaraGramNET is an independent marketplace. By using the service, you agree to provide accurate information, follow applicable laws and respect the rules of the platforms connected to any digital product.",
    "Listings must be accurate, authorized for transfer and compliant with our moderation rules. We may reject, suspend or remove listings where the transfer appears prohibited, misleading or unlawful.",
    "Marketplace chat is for on-platform communication. Do not send phone numbers, email addresses, social handles, or off-platform links. Photo and voice-note attachments may be held for moderator review before the other participant can view them.",
    "Do not submit payment credentials outside a clearly disclosed, approved payment flow. JaraGramNET does not currently collect payments or represent its ordinary bank accounts as escrow.",
    "These terms are a draft for product development and require review by qualified Nigerian counsel before commercial launch."
  ]} />;
}
