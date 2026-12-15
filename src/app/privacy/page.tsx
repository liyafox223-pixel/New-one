import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <InfoPage eyebrow="Your information" title="Privacy policy" paragraphs={[
    "JaraGramNET should collect only the information needed to operate accounts, support listings and respond to support requests. Do not send sensitive payment or identity documents until a verified flow is available.",
    "Account information is intended to be processed by configured hosting and authentication providers. Production use requires the operator to publish accurate retention, data-subject request, processor and security details.",
    "This draft is not legal advice and must be reviewed and completed by qualified Nigerian counsel before launch."
  ]} />;
}
