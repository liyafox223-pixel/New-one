import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChatRoom } from "@/components/chat-room";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Chat is not configured</h1><p>Connect Supabase before opening conversations.</p></div></div></section>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: conversation, error } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id, status, listings(title, slug)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load conversation.");
  if (!conversation || ![conversation.buyer_id, conversation.seller_id].includes(user.id)) notFound();

  const listing = conversation.listings as unknown as { title: string; slug: string } | null;
  if (!listing) notFound();
  return (
    <section className="page-section chat-page">
      <div className="shell narrow-shell">
        <Link className="back-link" href="/messages">← All messages</Link>
        <div className="chat-page-heading">
          <span className="eyebrow">{conversation.buyer_id === user.id ? "Buyer conversation" : "Seller conversation"}</span>
          <h1>{listing?.title ?? "Marketplace conversation"}</h1>
          <Link href={`/products/${listing.slug}`}>View listing</Link>
        </div>
        <ChatRoom conversationId={conversation.id} currentUserId={user.id} />
      </div>
    </section>
  );
}
