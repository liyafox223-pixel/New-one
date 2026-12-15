import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function requestHasSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!requestHasSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Chat is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Create an account to contact a seller." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("listingId" in body) || typeof body.listingId !== "string") {
    return NextResponse.json({ error: "A listing is required." }, { status: 400 });
  }

  const { data: conversationId, error } = await supabase.rpc("get_or_create_conversation", {
    p_listing_id: body.listingId,
  });
  if (error) {
    const status = error.code === "P0002" ? 404 : error.code === "42501" ? 403 : 500;
    return NextResponse.json({ error: error.code === "P0002" ? "This listing is no longer available." : error.message }, { status });
  }
  return NextResponse.json({ conversationId }, { status: 201 });
}
