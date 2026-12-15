import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About JaraGramNET",
  description: "JaraGramNET is an independent digital marketplace being built for transparent discovery and trade.",
};

export default function AboutPage() {
  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading">
          <span className="eyebrow">Our purpose</span>
          <h1>A more considered digital marketplace.</h1>
        </div>
        <div className="prose">
          <p>JaraGramNET is an independent marketplace project focused on clear product information, transparent pricing and careful transaction design.</p>
          <p>We are not affiliated with JaraGram or any social media company. Listings may be moderated or restricted where a transfer conflicts with platform rules, applicable law or our marketplace policies.</p>
          <p>We will not claim that a transaction is protected by escrow or a payment provider until that arrangement is approved and implemented.</p>
        </div>
      </div>
    </section>
  );
}
