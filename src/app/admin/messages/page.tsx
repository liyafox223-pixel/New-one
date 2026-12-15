import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminChatReview } from "@/components/admin-chat-review";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat attachment moderation" };

export default async function AdminMessagesPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return <section className="page-section"><div className="shell narrow-shell"><div className="empty-state"><h1>Moderation is not configured</h1><p>Connect Supabase to review private chat attachments.</p></div></div></section>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: role, error: roleError } = await supabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (roleError) throw new Error("Could not verify moderation access.");
  if (!role || !["admin", "moderator"].includes(role.role)) redirect("/");

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, sender_id, body, message_type, attachment_path, attachment_content_type, created_at, conversations(listings(title))")
    .eq("moderation_status", "pending")
    .in("message_type", ["image", "voice"])
    .order("created_at", { ascending: true })
    .limit(50);
  if (error) throw new Error("Could not load attachments for review.");

  const items = await Promise.all((messages ?? []).map(async (message) => {
    const { data, error: signedUrlError } = await supabase.storage
      .from("chat-attachments")
      .createSignedUrl(message.attachment_path, 120);
    if (signedUrlError) throw new Error("Could not load an attachment for moderation.");
    return { ...message, signed_url: data.signedUrl };
  }));

  return (
    <section className="page-section">
      <div className="shell">
        <div className="page-heading"><span className="eyebrow">Admin moderation</span><h1>Chat attachments</h1><p>Inspect every photo or voice note for contact details and policy violations before release. Approving an attachment makes it visible to both conversation participants.</p></div>
        {!items.length ? <div className="empty-state"><h2>No attachments awaiting review</h2><p>New media messages remain private until reviewed.</p></div> : (
          <div className="admin-list">
            {items.map((item) => {
              const conversation = item.conversations as unknown as { listings: { title: string } | null } | null;
              return (
                <article className="admin-listing-card admin-chat-card" key={item.id}>
                  <div className="admin-chat-preview">
                    <h2>{conversation?.listings?.title ?? "Marketplace conversation"}</h2>
                    <small>{item.message_type} · {new Date(item.created_at).toLocaleString("en-NG")}</small>
                    {item.body && <p>{item.body}</p>}
                    {item.message_type === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img alt="Private chat attachment for moderation" src={item.signed_url} />
                    ) : <audio controls preload="none" src={item.signed_url}>Voice note</audio>}
                  </div>
                  <AdminChatReview messageId={item.id} />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
