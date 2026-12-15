import type { Metadata } from "next";
import { MarketplaceResults } from "@/components/marketplace-results";
import { getPublicListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Browse eligible digital products on JaraGramNET.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MarketplacePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : undefined;
  const category = typeof params.category === "string" ? params.category : undefined;
  const rawSort = typeof params.sort === "string" ? params.sort : "newest";
  const sort = ["newest", "price_asc", "price_desc"].includes(rawSort)
    ? (rawSort as "newest" | "price_asc" | "price_desc")
    : "newest";
  const result = await getPublicListings({ query, category, sort });

  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading">
          <span className="eyebrow">Discover digital products</span>
          <h1>Marketplace</h1>
          <p>Browse published listings and compare details before you decide.</p>
        </div>
        <MarketplaceResults result={result} search={{ query, category, sort }} />
      </div>
    </section>
  );
}
