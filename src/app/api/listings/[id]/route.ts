import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

function isMoneyAmount(value: string) {
  return /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value) &&
    !/^0(?:\.0{1,2})?$/.test(value);
}

export async function PATCH(request: Request, { params }: Context) {
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    validOrigin = Boolean(origin) && new URL(origin!).origin === new URL(request.url).origin;
  } catch {
    validOrigin = false;
  }
  if (!validOrigin) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Listing service is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("status" in body)) {
    return NextResponse.json({ error: "Invalid listing update." }, { status: 400 });
  }

  const { id } = await params;
  if (body.status === "archived") {
    const { data, error } = await supabase
      .from("listings")
      .update({ status: "archived" })
      .eq("id", id)
      .eq("seller_id", user.id)
      .not("status", "in", '("sold","archived")')
      .select("id")
      .maybeSingle();
    if (error) return NextResponse.json({ error: "Could not archive this listing." }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Listing is unavailable or cannot be archived." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  if (
    !("title" in body) || typeof body.title !== "string" ||
    !("description" in body) || typeof body.description !== "string" ||
    !("price" in body) || typeof body.price !== "string" ||
    !("category" in body) || typeof body.category !== "string" ||
    !("deliveryInformation" in body) || typeof body.deliveryInformation !== "string"
  ) {
    return NextResponse.json({ error: "Provide all required listing fields." }, { status: 400 });
  }

  const title = body.title.trim();
  const description = body.description.trim();
  const deliveryInformation = body.deliveryInformation.trim();
  if (title.length < 5 || title.length > 140 || description.length < 20 || description.length > 10000) {
    return NextResponse.json({ error: "Enter a valid title and description." }, { status: 400 });
  }
  if (!isMoneyAmount(body.price) || deliveryInformation.length > 2000) {
    return NextResponse.json({ error: "Enter a valid price and delivery information." }, { status: 400 });
  }

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", body.category)
    .eq("is_active", true)
    .maybeSingle();
  if (categoryError || !category) return NextResponse.json({ error: "Select an active category." }, { status: 400 });

  const { data, error } = await supabase
    .from("listings")
    .update({
      title,
      description,
      price_ngn: body.price,
      category_id: category.id,
      delivery_information: deliveryInformation,
      status: "pending_review",
    })
    .eq("id", id)
    .eq("seller_id", user.id)
    .not("status", "in", '("sold","archived")')
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update this listing." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Listing is unavailable or cannot be edited." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
