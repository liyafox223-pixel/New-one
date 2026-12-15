import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingArchiveButton } from "@/components/listing-archive-button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/site";

export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerDashboardPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <section className="page-section"><div className="shell narrow-shell">
        <div className="empty-state"><h1>Seller dashboard unavailable</h1><p>Configure Supabase Auth and the database before using seller tools.</p></div>
      </div></section>
    );
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const [
    { data: seller, error: sellerError },
    { data: listings, error: listingError },
    { count: listingCount, error: listingCountError },
    { count: publishedCount, error: publishedCountError },
  ] = await Promise.all([
    supabase.from("sellers").select("status").eq("user_id", user.id).maybeSingle(),
    supabase.from("listings").select("id, title, status, price_ngn, created_at").eq("seller_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", user.id),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", user.id).eq("status", "published"),
  ]);
  if (sellerError || listingError || listingCountError || publishedCountError) {
    throw new Error("Could not load seller dashboard.");
  }

  return (
    <section className="page-section">
      <div className="shell">
        <div className="dashboard-heading">
          <div><span className="eyebrow">Seller workspace</span><h1>Your dashboard</h1><p>{user.email}</p></div>
          <div className="dashboard-actions">
            <Link className="button button-outline" href="/messages">Messages</Link>
            <Link className="button" href="/seller/listings/new">Add a listing</Link>
          </div>
        </div>
        {!seller ? (
          <div className="notice-box"><p>This account does not have a seller profile. Register as a seller to access listing tools.</p></div>
        ) : (
          <>
            <div className="seller-status"><strong>Seller status</strong><span className={`status-pill status-${seller.status}`}>{seller.status}</span>
              {seller.status !== "active" && <p>Your seller access is awaiting review. Listing creation becomes available after approval.</p>}
            </div>
            <div className="dashboard-stats">
              <article><span>Total listings</span><strong>{listingCount ?? 0}</strong></article>
              <article><span>Published listings</span><strong>{publishedCount ?? 0}</strong></article>
              <article><span>Orders</span><strong className="stat-unavailable">Not enabled</strong><small>Checkout and order processing are not operational.</small></article>
              <article><span>Earnings</span><strong className="stat-unavailable">Not enabled</strong><small>No verified payments or seller proceeds are recorded.</small></article>
            </div>
            <section className="dashboard-panel">
              <div className="panel-heading"><h2>Recent listings</h2><Link href="/seller/listings/new">Add product →</Link></div>
              {!listings?.length ? <p className="dashboard-empty">No listings yet. Once seller access is approved, you can create your first listing.</p> : (
                <div className="listing-table">
                  {listings.map((item) => (
                    <div className="listing-row" key={item.id}>
                      <strong>{item.title}</strong>
                      <span className={`status-pill status-${item.status}`}>{item.status.replace("_", " ")}</span>
                      <span>{formatNaira(String(item.price_ngn))}</span>
                      <div className="listing-row-actions">
                        {item.status !== "sold" && item.status !== "archived" && <Link href={`/seller/listings/${item.id}/edit`}>Edit</Link>}
                        {item.status !== "sold" && item.status !== "archived" && <ListingArchiveButton id={item.id} />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {listingCount !== null && listingCount > (listings?.length ?? 0) && (
                <p className="dashboard-empty">Showing the 20 most recent of {listingCount} listings.</p>
              )}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
