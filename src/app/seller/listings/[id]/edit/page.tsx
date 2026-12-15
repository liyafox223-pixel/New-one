import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ListingEditForm } from "@/components/listing-edit-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Listing tools unavailable</h1><p>Configure Supabase before editing listings.</p></div></div></section>;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("listings")
    .select("id, slug, title, description, price_ngn, image_url, seller_id, seo_title, seo_description, delivery_information, categories!inner(slug)")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load listing for editing.");
  if (!data) notFound();

  const category = data.categories as unknown as { slug: string };
  const listing = {
    id: data.id,
    slug: data.slug,
    title: data.title,
    description: data.description,
    price_ngn: String(data.price_ngn),
    image_url: data.image_url,
    seller_id: data.seller_id,
    seo_title: data.seo_title,
    seo_description: data.seo_description,
    category_slug: category.slug,
    delivery_information: data.delivery_information,
  };

  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading"><span className="eyebrow">Seller workspace</span><h1>Edit listing</h1><p>Changing a published listing sends it back for moderation.</p></div>
        <ListingEditForm listing={listing} />
        <Link className="back-link" href="/seller/dashboard">← Back to dashboard</Link>
      </div>
    </section>
  );
}
