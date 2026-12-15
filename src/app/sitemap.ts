import type { MetadataRoute } from "next";
import { categories } from "@/lib/categories";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    "",
    "/marketplace",
    "/categories",
    "/how-it-works",
    "/about",
    "/contact",
    "/faq",
    "/terms",
    "/privacy",
    "/refund-policy",
    "/dispute-policy",
    "/seller-guidelines",
    "/buyer-guidelines",
    "/blog",
  ];

  const entries: MetadataRoute.Sitemap = [
    ...staticPaths.map((path) => ({
      url: siteUrl(path || "/"),
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...categories.map((category) => ({
      url: siteUrl(`/categories/${category.slug}`),
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return entries;

  for (let offset = 0; ; offset += 1000) {
    const { data: listings, error: listingError } = await supabase
      .from("listings")
      .select("slug, updated_at")
      .eq("status", "published")
      .eq("availability", "available")
      .order("updated_at", { ascending: false })
      .range(offset, offset + 999);
    if (listingError) throw new Error(`Could not build product sitemap: ${listingError.message}`);
    for (const listing of listings ?? []) {
      entries.push({
        url: siteUrl(`/products/${listing.slug}`),
        lastModified: new Date(listing.updated_at),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    if (!listings || listings.length < 1000) break;
  }

  for (let offset = 0; ; offset += 1000) {
    const { data: posts, error: postError } = await supabase
      .from("blog_posts")
      .select("slug, updated_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("updated_at", { ascending: false })
      .range(offset, offset + 999);
    if (postError) throw new Error(`Could not build article sitemap: ${postError.message}`);
    for (const post of posts ?? []) {
      entries.push({
        url: siteUrl(`/blog/${post.slug}`),
        lastModified: new Date(post.updated_at),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    if (!posts || posts.length < 1000) break;
  }

  for (let offset = 0; ; offset += 1000) {
    const { data: sellers, error: sellerError } = await supabase
      .from("seller_public_profiles")
      .select("slug, updated_at")
      .order("updated_at", { ascending: false })
      .range(offset, offset + 999);
    if (sellerError) throw new Error(`Could not build seller sitemap: ${sellerError.message}`);
    for (const seller of sellers ?? []) {
      entries.push({
        url: siteUrl(`/sellers/${seller.slug}`),
        lastModified: new Date(seller.updated_at),
        changeFrequency: "weekly",
        priority: 0.5,
      });
    }
    if (!sellers || sellers.length < 1000) break;
  }

  return entries;
}
