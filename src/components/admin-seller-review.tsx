"use client";

import { useState } from "react";

type Props = { userId: string };

export function AdminSellerReview({ userId }: Props) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function review(status: "active" | "suspended") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/sellers/${userId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update seller.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update seller.");
      setBusy(false);
    }
  }

  return (
    <div className="review-actions">
      <button className="button button-small" disabled={busy} onClick={() => void review("active")} type="button">Approve seller</button>
      <button className="button button-small button-danger" disabled={busy} onClick={() => void review("suspended")} type="button">Suspend</button>
      {message && <small aria-live="polite">{message}</small>}
    </div>
  );
}
