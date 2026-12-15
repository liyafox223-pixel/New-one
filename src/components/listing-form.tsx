"use client";

import { useState, type FormEvent } from "react";
import { categories } from "@/lib/categories";

export function ListingForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/listings", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      if (response.redirected) {
        window.location.assign(response.url);
        return;
      }
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not submit listing.");
      setMessage("Listing submitted for review.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="listing-form" encType="multipart/form-data" onSubmit={(event) => void submit(event)}>
      <label>Product title<input maxLength={140} minLength={5} name="title" required /></label>
      <label>Category<select name="category" required><option value="">Select category</option>{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select></label>
      <label>Price (NGN)<input inputMode="decimal" max="999999999999.99" min="0.01" name="price" pattern="^[0-9]{1,12}(\\.[0-9]{1,2})?$" required /></label>
      <label>Description<textarea maxLength={10000} minLength={20} name="description" required rows={7} /></label>
      <label>Delivery information<textarea maxLength={2000} name="deliveryInformation" rows={3} /></label>
      <label>Product images (JPEG, PNG or WebP; up to 5 files, 3.5 MB total)<input accept="image/jpeg,image/png,image/webp" multiple name="images" type="file" /></label>
      <p className="small-note">Your listing will be sent for moderation. Account transfers may be restricted by third-party rules; do not make unsupported safety guarantees.</p>
      {message && <p aria-live="polite" className="form-message">{message}</p>}
      <button className="button" disabled={busy} type="submit">{busy ? "Submitting..." : "Submit for review"}</button>
    </form>
  );
}
