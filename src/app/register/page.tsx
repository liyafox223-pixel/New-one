import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Create a buyer account",
  description: "Create an optional buyer account for JaraGramNET conversations and account features.",
};

export default function RegisterPage() {
  return (
    <section className="page-section">
      <div className="shell auth-shell auth-login-shell">
        <div className="auth-intro">
          <span className="eyebrow">Optional buyer account</span>
          <h1>Join JaraGramNET.</h1>
          <p>Browsing does not require an account. Create one if you want to contact sellers and use account features.</p>
        </div>
        <AuthForm mode="buyer-signup" />
      </div>
    </section>
  );
}
