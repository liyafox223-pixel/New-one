import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const MAX_IMAGE_BYTES = 3_500 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 3_500 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function isValidImage(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/webp")
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

function isMoneyAmount(value: string) {
  return /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value) &&
    !/^0(?:\.0{1,2})?$/.test(value);
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "The complete listing request must be no larger than 4 MB." }, { status: 413 });
  }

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
  if (!supabase) return NextResponse.json({ error: "Listing service is not configured." }, { status: 503 });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to create a listing." }, { status: 401 });

  const { data: seller, error: sellerError } = await supabase
    .from("sellers")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (sellerError) return NextResponse.json({ error: "Could not verify seller access." }, { status: 500 });
  if (seller?.status !== "active") return NextResponse.json({ error: "Seller access is not active." }, { status: 403 });

  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const categorySlug = String(form.get("category") ?? "");
  const price = String(form.get("price") ?? "");
  const deliveryInformation = String(form.get("deliveryInformation") ?? "").trim();
  const rawImages = form.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);

  if (title.length < 5 || title.length > 140 || description.length < 20 || description.length > 10000) {
    return NextResponse.json({ error: "Enter a valid title and description." }, { status: 400 });
  }
  if (!isMoneyAmount(price)) return NextResponse.json({ error: "Enter a valid NGN price with up to two decimals." }, { status: 400 });
  if (rawImages.length > 5) return NextResponse.json({ error: "Upload no more than five images." }, { status: 400 });
  if (deliveryInformation.length > 2000) return NextResponse.json({ error: "Delivery information is too long." }, { status: 400 });
  if (
    rawImages.some((image) => !allowedTypes.has(image.type) || image.size > MAX_IMAGE_BYTES) ||
    rawImages.reduce((total, image) => total + image.size, 0) > MAX_TOTAL_IMAGE_BYTES
  ) {
    return NextResponse.json({ error: "Images must be JPEG, PNG or WebP and total no more than 3.5 MB." }, { status: 400 });
  }

  const imageData = await Promise.all(rawImages.map(async (image) => ({
    image,
    bytes: new Uint8Array(await image.arrayBuffer()),
  })));
  if (imageData.some(({ image, bytes }) => !isValidImage(image.type, bytes))) {
    return NextResponse.json({ error: "An uploaded file does not match its declared image type." }, { status: 400 });
  }

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("slug", categorySlug)
    .eq("is_active", true)
    .maybeSingle();
  if (categoryError || !category) return NextResponse.json({ error: "Select an active category." }, { status: 400 });

  const listingId = randomUUID();
  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
  const slug = `${slugBase}-${listingId.slice(0, 8)}`;
  const uploaded: Array<{ path: string; url: string; alt: string }> = [];
  for (const [index, { image, bytes }] of imageData.entries()) {
    const extension = image.type === "image/jpeg" ? "jpg" : image.type.slice("image/".length);
    const path = `${user.id}/${listingId}/${randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("listing-images")
      .upload(path, bytes, { contentType: image.type, upsert: false });
    if (uploadError) {
      if (uploaded.length) await supabase.storage.from("listing-images").remove(uploaded.map((entry) => entry.path));
      return NextResponse.json({ error: "Image upload failed. Check storage setup and try again." }, { status: 500 });
    }
    const { data: publicUrl } = supabase.storage.from("listing-images").getPublicUrl(path);
    uploaded.push({ path, url: publicUrl.publicUrl, alt: `${title} product image ${index + 1}` });
  }

  const { error: insertError } = await supabase.from("listings").insert({
    id: listingId,
    seller_id: user.id,
    category_id: category.id,
    slug,
    title,
    description,
    price_ngn: price,
    image_url: uploaded[0]?.url ?? null,
    delivery_information: deliveryInformation,
    status: "pending_review",
  });
  if (insertError) {
    if (uploaded.length) await supabase.storage.from("listing-images").remove(uploaded.map((entry) => entry.path));
    return NextResponse.json({ error: "Listing could not be saved. Check your seller access and try again." }, { status: 500 });
  }

  if (uploaded.length) {
    const { error: imagesError } = await supabase.from("listing_images").insert(
      uploaded.map((image, index) => ({
        listing_id: listingId,
        storage_path: image.path,
        alt_text: image.alt,
        sort_order: index,
      })),
    );
    if (imagesError) {
      return NextResponse.json({ error: "Listing was saved but image metadata could not be recorded. Contact support before resubmitting." }, { status: 500 });
    }
  }

  return NextResponse.redirect(new URL("/seller/dashboard?listing=submitted", request.url), 303);
}
