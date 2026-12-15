"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = { mode: "login" | "seller-signup" | "buyer-signup"; initialMessage?: string };

export function AuthForm({ mode, initialMessage = "" }: Props) {
  const router = useRouter();
  const isSignup = mode !== "login";
  const isSellerSignup = mode === "seller-signup";
  const [message, setMessage] = useState(initialMessage);
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setMessage("");
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setMessage("Account services are not configured yet. Please try again later.");
      return;
    }

    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    setBusy(true);

    try {
      if (isSignup) {
        const fullName = String(formData.get("fullName") ?? "").trim();
        const phone = String(formData.get("phone") ?? "").trim();
        const businessName = String(formData.get("businessName") ?? "").trim();
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${isSellerSignup ? "/seller/dashboard" : "/messages"}`,
            data: {
              full_name: fullName,
              phone,
              business_name: isSellerSignup ? businessName || null : null,
              account_type: isSellerSignup ? "seller" : "buyer",
              terms_accepted: true,
              terms_version: "2026-12-15",
            },
          },
        });
        if (error) throw error;
        setMessage(
          isSellerSignup
            ? "Check your email to verify your address. Seller access remains pending until approved."
            : "Check your email to verify your address before logging in.",
        );
      } else {
        const { data: session, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: seller, error: sellerError } = await supabase
          .from("sellers")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (sellerError) throw sellerError;
        router.replace(seller ? "/seller/dashboard" : "/messages");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to complete the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      action={(formData) => void submit(formData)}
      className="auth-form"
    >
      {isSignup && (
        <>
          <label>Full name<input autoComplete="name" minLength={2} name="fullName" required /></label>
          {isSellerSignup && <label>Phone number<input autoComplete="tel" name="phone" type="tel" /></label>}
          {isSellerSignup && <label>Business name <span>(optional)</span><input autoComplete="organization" name="businessName" /></label>}
          <label>Email address<input autoComplete="email" name="email" required type="email" /></label>
          <label>Password<input autoComplete="new-password" minLength={12} name="password" required type="password" /></label>
          <label className="terms-check"><input name="terms" required type="checkbox" /><span>I accept the <Link href="/terms">Terms</Link>{isSellerSignup && <> and <Link href="/seller-guidelines">Seller Guidelines</Link></>}.</span></label>
        </>
      )}
      {!isSignup && (
        <>
          <label>Email address<input autoComplete="email" name="email" required type="email" /></label>
          <label>Password<input autoComplete="current-password" name="password" required type="password" /></label>
        </>
      )}
      {message && <p aria-live="polite" className="form-message">{message}</p>}
      <button className="button" disabled={busy} type="submit">{busy ? "Please wait..." : isSellerSignup ? "Create seller account" : mode === "buyer-signup" ? "Create buyer account" : "Log in"}</button>
      <p className="auth-switch">
        {isSignup ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/register">Create a buyer account</Link> or <Link href="/sell">register as a seller</Link>.</>}
      </p>
    </form>
  );
}
