import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketplaceResults } from "@/components/marketplace-results";
import { getPublicListings, getPublicSeller } from "@/lib/marketplace";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const seller = await getPublicSeller(slug);
  if (!seller) return { title: "Seller not found" };
  return {
    title: seller.display_name,
    description: seller.about || `Published marketplace listings from ${seller.display_name}.`,
    alternates: { canonical: siteUrl(`/sellers/${seller.slug}`) },
  };
}

export default async function SellerPage({ params }: Props) {
  const { slug } = await params;
  const seller = await getPublicSeller(slug);
  if (!seller) notFound();
  const result = await getPublicListings({ sellerId: seller.user_id });

  return (
    <section className="page-section">
      <div className="shell">
        <div className="seller-profile-heading">
          <span className="seller-avatar seller-avatar-large">{seller.display_name.slice(0, 1).toUpperCase()}</span>
          <div><span className="eyebrow">JaraGramNET seller</span><h1>{seller.display_name}</h1><p>{seller.about || "This seller has not added a profile description."}</p></div>
        </div>
        <h2 className="seller-listings-title">Published listings</h2>
        <MarketplaceResults result={result} search={{ sellerId: seller.user_id }} showFilters={false} />
      </div>
    </section>
  );
}
