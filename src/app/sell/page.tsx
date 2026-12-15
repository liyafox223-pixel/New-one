import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Start selling",
  description: "Register as a seller on JaraGramNET.",
};

export default function SellPage() {
  return (
    <section className="page-section">
      <div className="shell auth-shell">
        <div className="auth-intro">
          <span className="eyebrow">Seller registration</span>
          <h1>Start selling for free.</h1>
          <p>Register to create a seller profile. Listings are reviewed before publication and must follow our policies and applicable platform rules.</p>
          <p className="small-note">No paid listing subscription is required. Identity checks may be requested where required by law or service providers.</p>
        </div>
        <AuthForm mode="seller-signup" />
      </div>
    </section>
  );
}
