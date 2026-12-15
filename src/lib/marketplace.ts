import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PublicListing = {
  id: string;
  slug: string;
  title: string;
  description: string;
  price_ngn: string;
  category_slug: string;
  image_url: string | null;
  seller_id: string;
  seo_title: string | null;
  seo_description: string | null;
};

export type ListingSearch = {
  query?: string;
  category?: string;
  sellerId?: string;
  sort?: "newest" | "price_asc" | "price_desc";
};

export type PublicSeller = {
  user_id: string;
  slug: string;
  display_name: string;
  about: string;
};

export type ListingResult =
  | { configured: false; listings: [] }
  | { configured: true; listings: PublicListing[] };

export async function getPublicListings({
  query,
  category,
  sellerId,
  sort = "newest",
}: ListingSearch = {}): Promise<ListingResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, listings: [] };

  let request = supabase
    .from("listings")
    .select(
      "id, slug, title, description, price_ngn, image_url, seller_id, seo_title, seo_description, categories!inner(slug)",
    )
    .eq("status", "published")
    .eq("availability", "available");

  if (query?.trim()) request = request.ilike("title", `%${query.trim()}%`);
  if (category) request = request.eq("categories.slug", category);
  if (sellerId) request = request.eq("seller_id", sellerId);

  if (sort === "price_asc") request = request.order("price_ngn", { ascending: true });
  else if (sort === "price_desc")
    request = request.order("price_ngn", { ascending: false });
  else request = request.order("created_at", { ascending: false });

  const { data, error } = await request.limit(48);
  if (error) throw new Error(`Could not load marketplace listings: ${error.message}`);

  return {
    configured: true,
    listings: (data ?? []).map((row) => {
      const categoryData = row.categories as unknown as { slug: string };
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        price_ngn: String(row.price_ngn),
        category_slug: categoryData.slug,
        image_url: row.image_url,
        seller_id: row.seller_id,
        seo_title: row.seo_title,
        seo_description: row.seo_description,
      };
    }),
  };
}

export async function getPublicListing(slug: string): Promise<PublicListing | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("listings")
    .select(
      "id, slug, title, description, price_ngn, image_url, seller_id, seo_title, seo_description, categories!inner(slug)",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .eq("availability", "available")
    .maybeSingle();

  if (error) throw new Error(`Could not load listing: ${error.message}`);
  if (!data) return null;

  const categoryData = data.categories as unknown as { slug: string };
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    description: data.description,
    price_ngn: String(data.price_ngn),
    category_slug: categoryData.slug,
    image_url: data.image_url,
    seller_id: data.seller_id,
    seo_title: data.seo_title,
    seo_description: data.seo_description,
  };
}

export async function getPublicSeller(slug: string): Promise<PublicSeller | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("seller_public_profiles")
    .select("user_id, slug, display_name, about")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Could not load seller profile: ${error.message}`);
  return data as PublicSeller | null;
}

export async function getPublicSellerById(userId: string): Promise<PublicSeller | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("seller_public_profiles")
    .select("user_id, slug, display_name, about")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load seller profile: ${error.message}`);
  return data as PublicSeller | null;
}
