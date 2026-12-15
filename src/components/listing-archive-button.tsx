"use client";

import { useState } from "react";

export function ListingArchiveButton({ id }: { id: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function archive() {
    if (!window.confirm("Archive this listing? It will no longer appear in the marketplace.")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/listings/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not archive listing.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not archive listing.");
      setBusy(false);
    }
  }

  return (
    <>
      <button className="text-button" disabled={busy} onClick={() => void archive()} type="button">Archive</button>
      {message && <small aria-live="polite" className="row-error">{message}</small>}
    </>
  );
}
