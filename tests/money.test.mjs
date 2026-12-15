import assert from "node:assert/strict";
import test from "node:test";
import { calculateCommissions, formatNaira, parseNairaToKobo } from "../src/lib/money.mjs";

test("calculates both commissions from the original amount", () => {
  assert.deepEqual(calculateCommissions("100000"), {
    originalPriceNaira: "100000.00",
    buyerCommissionNaira: "10000.00",
    buyerPaysNaira: "110000.00",
    sellerCommissionNaira: "10000.00",
    sellerReceivesNaira: "90000.00",
    platformRevenueNaira: "20000.00",
  });
});

test("uses decimal-safe half-up rounding to the nearest kobo", () => {
  assert.equal(calculateCommissions("0.05", 1000, 1000).buyerCommissionNaira, "0.01");
  assert.equal(parseNairaToKobo("900719925474.09"), 90071992547409n);
});

test("rejects invalid amounts and commission rates", () => {
  assert.throws(() => parseNairaToKobo("1.234"), RangeError);
  assert.throws(() => calculateCommissions("0"), RangeError);
  assert.throws(() => calculateCommissions("100", 10001, 1000), RangeError);
});

test("formats a decimal NGN price without floating-point conversion", () => {
  assert.match(formatNaira("100000.25"), /100,000\.25/);
});
