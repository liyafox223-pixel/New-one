"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function MessageSellerButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function startConversation() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      const result = await response.json() as { conversationId?: string; error?: string };
      if (response.status === 401) {
        setMessage("Sign in with a buyer account to contact this seller.");
        setBusy(false);
        return;
      }
      if (!response.ok || !result.conversationId) {
        throw new Error(result.error ?? "Could not start this conversation.");
      }
      router.push(`/messages/${result.conversationId}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start this conversation.");
      setBusy(false);
    }
  }

  return (
    <div className="message-seller-action">
      <button className="button button-outline" disabled={busy} onClick={() => void startConversation()} type="button">
        {busy ? "Opening chat..." : "Message seller"}
      </button>
      {message && <p aria-live="polite" className="chat-action-message">{message} {message.startsWith("Sign in") && <Link href="/register">Create buyer account</Link>}</p>}
    </div>
  );
}
