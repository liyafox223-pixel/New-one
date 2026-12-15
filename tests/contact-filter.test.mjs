import assert from "node:assert/strict";
import test from "node:test";
import { containsContactDetails } from "../src/lib/chat/contact-filter.mjs";

test("blocks email addresses, phone numbers, links and social handles", () => {
  for (const text of [
    "Reach me at seller@example.com",
    "Call me on +234 813 057 6530",
    "Message me at wa.me/2348130576530",
    "My account is @seller_handle",
  ]) {
    assert.equal(containsContactDetails(text), true, text);
  }
});

test("blocks zero-width character attempts to obfuscate an email", () => {
  assert.equal(containsContactDetails("name@\u200Bexample.com"), true);
});

test("allows ordinary marketplace conversation", () => {
  for (const text of [
    "Could you share more details about delivery?",
    "The price is ₦100,000 and the listing is available.",
    "I can answer questions about the product here.",
  ]) {
    assert.equal(containsContactDetails(text), false, text);
  }
});
