import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Messages are not configured</h1><p>Connect Supabase to use private buyer and seller conversations.</p></div></div></section>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id, status, updated_at, listings(title, slug)")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Could not load your conversations.");

  const ids = (conversations ?? []).map((conversation) => conversation.id);
  const { data: messages, error: messagesError } = ids.length
    ? await supabase
      .from("messages")
      .select("conversation_id, sender_id, body, message_type, moderation_status, created_at")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
    : { data: [], error: null };
  if (messagesError) throw new Error("Could not load conversation previews.");

  const latest = new Map<string, NonNullable<typeof messages>[number]>();
  for (const message of messages ?? []) {
    if (!latest.has(message.conversation_id)) latest.set(message.conversation_id, message);
  }

  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading"><span className="eyebrow">Private conversations</span><h1>Messages</h1><p>Keep buyer and seller conversations on JaraGramNET. Contact details and off-platform links are blocked.</p></div>
        {!conversations?.length ? <div className="empty-state"><h2>No conversations yet</h2><p>Open an eligible listing and choose “Message seller” to start a conversation.</p></div> : (
          <div className="conversation-list">
            {conversations.map((conversation) => {
              const listing = conversation.listings as unknown as { title: string; slug: string } | null;
              const last = latest.get(conversation.id);
              const preview = !last ? "No messages yet" : last.moderation_status === "pending"
                ? "Attachment waiting for review"
                : last.moderation_status === "rejected"
                  ? "Attachment was not approved"
                  : last.message_type === "image" ? "Photo" : last.message_type === "voice" ? "Voice note" : last.body;
              return (
                <Link className="conversation-card" href={`/messages/${conversation.id}`} key={conversation.id}>
                  <span className="conversation-avatar">{listing?.title.slice(0, 1).toUpperCase() ?? "J"}</span>
                  <span className="conversation-copy">
                    <strong>{listing?.title ?? "Marketplace conversation"}</strong>
                    <small>{preview}</small>
                  </span>
                  <span className="conversation-meta"><span className="status-pill">{conversation.status}</span><small>{new Date(conversation.updated_at).toLocaleDateString("en-NG")}</small></span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
