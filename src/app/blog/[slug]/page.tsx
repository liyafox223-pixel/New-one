import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedBlogPost } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.seo_title || post.title,
    description: post.seo_description || post.excerpt,
    alternates: post.canonical_url ? { canonical: post.canonical_url } : undefined,
    openGraph: { type: "article", title: post.title, description: post.excerpt },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug);
  if (!post) notFound();
  return (
    <article className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading"><span className="eyebrow">{new Date(post.published_at).toLocaleDateString("en-NG")}</span><h1>{post.title}</h1><p>{post.excerpt}</p></div>
        <div className="prose blog-body">{post.body}</div>
      </div>
    </article>
  );
}
