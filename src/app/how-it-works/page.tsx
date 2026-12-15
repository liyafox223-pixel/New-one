import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "How it works",
  description: "Learn how browsing, selling and protected transactions are intended to work on JaraGramNET.",
};

const steps = [
  ["Explore", "Browse published listings without creating an account. Check the listing details, seller information and any applicable rules."],
  ["Make an informed choice", "Review the original price and applicable charges before proceeding. No payment is collected on this site until a compliant provider is configured."],
  ["Complete the order", "A live order flow will be available only after provider approval, server-side payment verification and safeguarded funds handling are in place."],
];

export default function HowItWorksPage() {
  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading">
          <span className="eyebrow">Clear from the start</span>
          <h1>How JaraGramNET works</h1>
          <p>We are building transaction flows around transparency, account security and clear expectations.</p>
        </div>
        <div className="steps-list">
          {steps.map(([title, detail], index) => (
            <article className="step-card" key={title}>
              <span className="step-number">0{index + 1}</span>
              <div><h2>{title}</h2><p>{detail}</p></div>
              <CheckCircle2 size={21} />
            </article>
          ))}
        </div>
        <div className="notice-box"><CheckCircle2 size={19} /><p>JaraGramNET is independent and is not affiliated with JaraGram or any social platform. Digital asset transfers may be restricted by third-party rules or applicable law.</p></div>
        <Link className="text-link" href="/marketplace">Browse marketplace <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
