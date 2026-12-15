import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminListingReview } from "@/components/admin-listing-review";
import { AdminSellerReview } from "@/components/admin-seller-review";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ShieldAlert } from "lucide-react";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Admin tools unavailable</h1><p>Configure Supabase before accessing admin tools.</p></div></div></section>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: role, error: roleError } = await supabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError) throw new Error("Could not verify administrator access.");
  if (!role || !["admin", "moderator"].includes(role.role)) redirect("/");

  const [{ data: listings, error }, { data: sellers, error: sellerError }] = await Promise.all([
    supabase
    .from("listings")
    .select("id, title, description, price_ngn, created_at")
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .limit(50),
    supabase
      .from("sellers")
      .select("user_id, profiles(full_name, business_name)")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
  ]);
  if (error || sellerError) throw new Error("Could not load admin review queues.");

  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading"><span className="eyebrow">Administration</span><h1>Listing review</h1><p>Review submitted listings for policy and compliance. Approval does not guarantee that a third-party platform permits a transfer.</p><Link className="text-link" href="/admin/messages">Review chat attachments →</Link></div>
        <aside className="admin-readiness" aria-label="Payment system status">
          <ShieldAlert aria-hidden="true" size={20} />
          <p><strong>Payments are disabled.</strong> Checkout, escrow-style fund handling, refunds and payouts are not connected or approved. No transactions or earnings are being recorded.</p>
        </aside>
        <section className="admin-section">
          <h2>Seller registrations</h2>
          {!sellers?.length ? <div className="empty-state"><p>No seller registrations are awaiting review.</p></div> : (
            <div className="admin-list">
              {sellers.map((seller) => {
                const profile = seller.profiles as unknown as { full_name: string; business_name: string | null } | null;
                return (
                  <article className="admin-listing-card" key={seller.user_id}>
                    <div><h2>{profile?.business_name || profile?.full_name || "Seller account"}</h2><small>Account: {seller.user_id}</small></div>
                    <AdminSellerReview userId={seller.user_id} />
                  </article>
                );
              })}
            </div>
          )}
        </section>
        <div className="page-heading admin-subheading"><span className="eyebrow">Moderation</span><h2>Listing review queue</h2></div>
        {!listings?.length ? <div className="empty-state"><h2>No listings awaiting review</h2><p>New submissions will appear here.</p></div> : (
          <div className="admin-list">
            {listings.map((listing) => (
              <article className="admin-listing-card" key={listing.id}>
                <div><h2>{listing.title}</h2><p>{listing.description}</p><small>NGN {listing.price_ngn} · Submitted {new Date(listing.created_at).toLocaleDateString("en-NG")}</small></div>
                <AdminListingReview listingId={listing.id} />
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
