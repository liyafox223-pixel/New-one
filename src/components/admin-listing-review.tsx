"use client";

import { useState } from "react";

type Props = { listingId: string };

export function AdminListingReview({ listingId }: Props) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function review(status: "published" | "rejected") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/listings/${listingId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update listing.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update listing.");
      setBusy(false);
    }
  }

  return (
    <div className="review-actions">
      <button className="button button-small" disabled={busy} onClick={() => void review("published")} type="button">Approve</button>
      <button className="button button-small button-danger" disabled={busy} onClick={() => void review("rejected")} type="button">Reject</button>
      {message && <small aria-live="polite">{message}</small>}
    </div>
  );
}
