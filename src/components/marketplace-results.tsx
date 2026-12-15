import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";
import { categories } from "@/lib/categories";
import { formatNaira } from "@/lib/site";
import type { ListingResult, ListingSearch } from "@/lib/marketplace";

type Props = {
  result: ListingResult;
  search: ListingSearch;
  showFilters?: boolean;
};

export function MarketplaceResults({ result, search, showFilters = true }: Props) {
  return (
    <>
      {showFilters && (
        <form action="/marketplace" className="filter-bar">
          <label className="search-field">
            <Search aria-hidden="true" size={19} />
            <span className="sr-only">Search products</span>
            <input autoComplete="off" defaultValue={search.query} name="q" placeholder="Search digital products" type="search" />
          </label>
          <select aria-label="Category" defaultValue={search.category ?? ""} name="category">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>{category.name}</option>
            ))}
          </select>
          <select aria-label="Sort listings" defaultValue={search.sort ?? "newest"} name="sort">
            <option value="newest">Recently listed</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
          <button className="button" type="submit">Search</button>
        </form>
      )}
      {!result.configured ? (
        <div className="empty-state">
          <span className="empty-icon"><ShieldCheck size={26} /></span>
          <h2>Marketplace setup in progress</h2>
          <p>Listings will appear here after the Supabase database is configured. No sample or invented listings are shown.</p>
          <Link className="text-link" href="/how-it-works">Learn how JaraGramNET works</Link>
        </div>
      ) : result.listings.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon"><Search size={26} /></span>
          <h2>No published listings yet</h2>
          <p>Try another search, or check back when sellers have published eligible listings.</p>
        </div>
      ) : (
        <div className="product-grid">
          {result.listings.map((listing) => (
            <article className="product-card" key={listing.id}>
              <Link aria-label={`View ${listing.title}`} className="product-image" href={`/products/${listing.slug}`}>
                {listing.image_url ? (
                  // Listing images are uploaded to the configured storage bucket.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt={`${listing.title} listing image`} decoding="async" loading="lazy" src={listing.image_url} />
                ) : <span className="product-image-placeholder"><ShieldCheck size={30} /></span>}
              </Link>
              <div className="product-card-body">
                <span className="eyebrow">{categories.find((item) => item.slug === listing.category_slug)?.name ?? "Digital product"}</span>
                <h2><Link href={`/products/${listing.slug}`}>{listing.title}</Link></h2>
                <p>{listing.description}</p>
                <div className="product-card-bottom">
                  <strong>{formatNaira(listing.price_ngn)}</strong>
                  <Link aria-label={`View ${listing.title}`} className="round-link" href={`/products/${listing.slug}`}>→</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
