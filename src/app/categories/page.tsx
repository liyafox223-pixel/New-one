import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { categories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "Categories",
  description: "Explore digital product categories on JaraGramNET.",
};

export default function CategoriesPage() {
  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading">
          <span className="eyebrow">Browse by interest</span>
          <h1>Marketplace categories</h1>
          <p>Explore eligible digital products by category. Listings are subject to moderation and applicable platform rules.</p>
        </div>
        <div className="category-grid category-grid-large">
          {categories.map(({ name, slug, description, icon: Icon }, index) => (
            <Link className="category-card" href={`/categories/${slug}`} key={slug}>
              <span className={`category-icon category-tone-${(index % 6) + 1}`}><Icon size={23} strokeWidth={1.8} /></span>
              <span className="category-card-copy"><strong>{name}</strong><small>{description}</small></span>
              <ArrowRight className="category-arrow" size={17} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
