import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Frequently asked questions" };

export default function FAQPage() {
  const questions = [
    ["Can I browse without an account?", "Yes. Public marketplace browsing does not require registration."],
    ["Can I buy without registering?", "Guest checkout is planned, but payment is not enabled yet. This site will not collect payment details."],
    ["Are listings free?", "Ordinary listings are intended to be free, subject to fair-use, moderation and compliance rules."],
    ["Does JaraGramNET provide escrow?", "No. A safeguarded payment and escrow-style arrangement is not active and will not be represented as approved until confirmed by the provider and applicable regulators."],
  ];
  return <>
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: questions.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        }).replace(/</g, "\\u003c"),
      }}
    />
    <InfoPage eyebrow="Frequently asked questions" title="Questions, answered." paragraphs={[
      ...questions.map(([question, answer]) => `${question} ${answer}`),
    ]} />
  </>;
}
