"use client";

import { useState, type FormEvent } from "react";
import { categories } from "@/lib/categories";
import type { PublicListing } from "@/lib/marketplace";

type Props = {
  listing: PublicListing & { delivery_information: string };
};

export function ListingEditForm({ listing }: Props) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/listings/${listing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          description: formData.get("description"),
          price: formData.get("price"),
          category: formData.get("category"),
          deliveryInformation: formData.get("deliveryInformation"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update listing.");
      setMessage("Changes saved and submitted for review.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="listing-form" onSubmit={(event) => void submit(event)}>
      <label>Product title<input defaultValue={listing.title} maxLength={140} minLength={5} name="title" required /></label>
      <label>Category<select defaultValue={listing.category_slug} name="category" required>{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}</select></label>
      <label>Price (NGN)<input defaultValue={listing.price_ngn} inputMode="decimal" name="price" pattern="^[0-9]{1,12}(\\.[0-9]{1,2})?$" required /></label>
      <label>Description<textarea defaultValue={listing.description} maxLength={10000} minLength={20} name="description" required rows={7} /></label>
      <label>Delivery information<textarea defaultValue={listing.delivery_information} maxLength={2000} name="deliveryInformation" rows={3} /></label>
      <p className="small-note">Changes to a published listing return it to moderation. Existing listing images are not changed by this form.</p>
      {message && <p aria-live="polite" className="form-message">{message}</p>}
      <button className="button" disabled={busy} type="submit">{busy ? "Saving..." : "Save changes"}</button>
    </form>
  );
}
