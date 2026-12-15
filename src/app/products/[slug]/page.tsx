import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getPublicListing, getPublicSellerById } from "@/lib/marketplace";
import { MessageSellerButton } from "@/components/message-seller-button";
import { categories } from "@/lib/categories";
import { formatNaira, siteUrl } from "@/lib/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getPublicListing(slug);
  if (!listing) return { title: "Product not found" };
  return {
    title: listing.seo_title || listing.title,
    description: listing.seo_description || listing.description.slice(0, 155),
    alternates: { canonical: siteUrl(`/products/${listing.slug}`) },
    openGraph: { type: "website", title: listing.seo_title || listing.title, description: listing.seo_description || listing.description.slice(0, 155) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const listing = await getPublicListing(slug);
  if (!listing) notFound();

  const category = categories.find((item) => item.slug === listing.category_slug);
  const seller = await getPublicSellerById(listing.seller_id);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description,
    image: listing.image_url ? [listing.image_url] : undefined,
    category: category?.name,
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: listing.price_ngn,
      availability: "https://schema.org/InStock",
      url: siteUrl(`/products/${listing.slug}`),
    },
  };
  return (
    <section className="page-section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="shell">
        <Link className="back-link" href="/marketplace"><ArrowLeft size={16} /> Back to marketplace</Link>
        <div className="product-detail">
          <div className="detail-image">
            {listing.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt={`${listing.title} product image`} decoding="async" fetchPriority="high" src={listing.image_url} />
            ) : <ShieldCheck size={48} />}
          </div>
          <div className="detail-copy">
            <span className="eyebrow">{category?.name ?? "Digital product"}</span>
            <h1>{listing.title}</h1>
            <p className="detail-description">{listing.description}</p>
            <div className="detail-price">{formatNaira(listing.price_ngn)} <small>listing price</small></div>
            {seller && <Link className="seller-link-card" href={`/sellers/${seller.slug}`}><span className="seller-avatar">{seller.display_name.slice(0, 1).toUpperCase()}</span><span><small>Listed by</small><strong>{seller.display_name}</strong></span></Link>}
            {seller && user?.id !== listing.seller_id && <MessageSellerButton listingId={listing.id} />}
            <div className="notice-box"><ShieldCheck size={19} /><p>Review the product details and applicable platform rules before purchasing. Checkout is not enabled until an approved payment provider is configured.</p></div>
            <button className="button" disabled type="button">Checkout unavailable</button>
            <p className="small-note">Buyers will not be charged until a compliant payment flow is configured.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
