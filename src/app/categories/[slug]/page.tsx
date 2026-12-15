import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketplaceResults } from "@/components/marketplace-results";
import { categories } from "@/lib/categories";
import { getPublicListings } from "@/lib/marketplace";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = categories.find((item) => item.slug === slug);
  return category
    ? {
        title: category.name,
        description: `${category.description} on JaraGramNET.`,
        alternates: { canonical: siteUrl(`/categories/${category.slug}`) },
      }
    : { title: "Category not found" };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();

  const result = await getPublicListings({ category: slug });
  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading">
          <span className="eyebrow">Category</span>
          <h1>{category.name}</h1>
          <p>{category.description}. Listings are subject to review and applicable third-party rules.</p>
        </div>
        <MarketplaceResults result={result} search={{ category: slug }} showFilters={false} />
      </div>
    </section>
  );
}
