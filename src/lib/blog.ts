import { createSupabaseServerClient } from "@/lib/supabase/server";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  published_at: string;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
};

export async function getPublishedBlogPosts(): Promise<{ configured: boolean; posts: BlogPost[] }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, posts: [] };
  const { data, error } = await supabase
    .from("blog_posts")
    .select("slug, title, excerpt, body, published_at, seo_title, seo_description, canonical_url")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });
  if (error) throw new Error(`Could not load articles: ${error.message}`);
  return { configured: true, posts: (data ?? []) as BlogPost[] };
}

export async function getPublishedBlogPost(slug: string): Promise<BlogPost | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("blog_posts")
    .select("slug, title, excerpt, body, published_at, seo_title, seo_description, canonical_url")
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw new Error(`Could not load article: ${error.message}`);
  return data as BlogPost | null;
}
