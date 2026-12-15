import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublishedBlogPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Guides to digital marketplaces, online business and safer transactions.",
};

export default async function BlogPage() {
  const { configured, posts } = await getPublishedBlogPosts();
  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading"><span className="eyebrow">JaraGramNET journal</span><h1>Ideas for digital trade.</h1><p>Original articles on digital marketplaces, online business, account security and transaction safety.</p></div>
        {!configured ? <div className="empty-state"><h2>Blog publishing is not configured</h2><p>Connect the database and publish reviewed articles to populate the journal.</p></div>
          : posts.length === 0 ? <div className="empty-state"><h2>No articles published yet</h2><p>We will share useful, reviewed guides here as they are ready.</p></div>
            : <div className="blog-grid">{posts.map((post) => (
              <article className="blog-card" key={post.slug}>
                <span className="eyebrow">{new Date(post.published_at).toLocaleDateString("en-NG")}</span>
                <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <p>{post.excerpt}</p>
                <Link className="text-link" href={`/blog/${post.slug}`}>Read article <ArrowRight size={15} /></Link>
              </article>
            ))}</div>}
      </div>
    </section>
  );
}
