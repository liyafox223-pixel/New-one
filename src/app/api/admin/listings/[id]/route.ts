import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = Boolean(origin) && new URL(origin!).origin === new URL(request.url).origin;
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });

  const { data: role, error: roleError } = await supabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError || !role || !["admin", "moderator"].includes(role.role)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("status" in body) || !["published", "rejected"].includes(String(body.status))) {
    return NextResponse.json({ error: "Choose an allowed review status." }, { status: 400 });
  }

  const { id } = await params;
  const { error: reviewError } = await supabase.rpc("review_listing", {
    p_listing_id: id,
    p_status: String(body.status),
  });
  if (reviewError) {
    const status = reviewError.code === "P0002" ? 409 : reviewError.code === "42501" ? 403 : 500;
    return NextResponse.json({ error: reviewError.message }, { status });
  }

  return NextResponse.json({ ok: true });
}
