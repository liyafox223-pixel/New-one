import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Add product" };

export default async function NewListingPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Listing tools unavailable</h1><p>Configure Supabase before creating listings.</p></div></div></section>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: seller } = await supabase.from("sellers").select("status").eq("user_id", user.id).maybeSingle();

  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading"><span className="eyebrow">Seller workspace</span><h1>Add a product</h1><p>Listings are submitted for review before publication. Make sure your listing complies with law and relevant platform rules.</p></div>
        {seller?.status !== "active" ? (
          <div className="notice-box"><p>Seller access is currently pending or inactive. You can create listings after the seller account is approved.</p></div>
        ) : (
          <ListingForm />
        )}
        <Link className="back-link" href="/seller/dashboard">← Back to dashboard</Link>
      </div>
    </section>
  );
}
