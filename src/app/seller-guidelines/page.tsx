import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Seller guidelines" };

export default function SellerGuidelinesPage() {
  return <InfoPage eyebrow="Seller standards" title="Seller guidelines" paragraphs={[
    "Only list digital products you are authorized to offer. Confirm that a transfer is permitted under the relevant platform terms and applicable law before submitting it.",
    "Describe the product accurately, disclose material limitations and use images you have rights to publish. Do not make guaranteed-growth, guaranteed-safety or unsupported ownership claims.",
    "Keep buyer conversations in the marketplace chat. Do not ask for or share phone numbers, email addresses, social handles or off-platform links. Media attachments are reviewed before they are visible to the other participant.",
    "Listings are subject to moderation. Seller access and listing publication may be held for review; a listing is not live until explicitly approved."
  ]} />;
}
