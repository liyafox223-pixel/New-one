import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = requestUrl.searchParams.get("next");
  const defaultDestination = new URL("/seller/dashboard", requestUrl);
  let destination = defaultDestination;
  if (nextPath) {
    try {
      const candidate = new URL(nextPath, requestUrl);
      if (candidate.origin === requestUrl.origin) destination = candidate;
    } catch {
      destination = defaultDestination;
    }
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.redirect(new URL("/login?error=auth_not_configured", requestUrl));
    }
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(destination);
  }

  return NextResponse.redirect(new URL("/login?error=verification_failed", requestUrl));
}
