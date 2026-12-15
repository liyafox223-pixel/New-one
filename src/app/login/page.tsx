import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Log in" };

type Props = { searchParams: Promise<{ error?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : "";
  const initialMessage = error === "auth_not_configured"
    ? "Account services are not configured. Please try again later."
    : error === "verification_failed"
      ? "We could not verify that sign-in link. Request a new email and try again."
      : "";

  return (
    <section className="page-section">
      <div className="shell auth-shell auth-login-shell">
        <div className="auth-intro">
          <span className="eyebrow">Welcome back</span>
          <h1>Log in to your account.</h1>
          <p>Manage your seller account and listings securely.</p>
        </div>
        <AuthForm initialMessage={initialMessage} mode="login" />
      </div>
    </section>
  );
}
