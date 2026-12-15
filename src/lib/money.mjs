const MONEY_PATTERN = /^(0|[1-9]\d{0,11})(?:\.(\d{1,2}))?$/;

export function parseNairaToKobo(value) {
  const match = MONEY_PATTERN.exec(value);
  if (!match) throw new RangeError("Amount must be a non-negative NGN value with at most two decimal places.");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

export function formatNaira(value) {
  const minor = parseNairaToKobo(value);
  const whole = minor / 100n;
  const fraction = (minor % 100n).toString().padStart(2, "0");
  const formatted = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(whole);
  return fraction === "00" ? formatted : `${formatted}.${fraction}`;
}

export function calculateCommissions(originalPriceNaira, buyerRateBps = 1000, sellerRateBps = 1000) {
  const originalPriceKobo = parseNairaToKobo(originalPriceNaira);
  if (originalPriceKobo <= 0n) throw new RangeError("Original product price must be greater than zero.");
  for (const rate of [buyerRateBps, sellerRateBps]) {
    if (!Number.isInteger(rate) || rate < 0 || rate > 10000) {
      throw new RangeError("Commission rates must be integer basis points between 0 and 10000.");
    }
  }

  const commission = (rateBps) =>
    (originalPriceKobo * BigInt(rateBps) + 5000n) / 10000n;
  const buyerFeeKobo = commission(buyerRateBps);
  const sellerFeeKobo = commission(sellerRateBps);
  const asNaira = (kobo) => `${kobo / 100n}.${(kobo % 100n).toString().padStart(2, "0")}`;

  return {
    originalPriceNaira: asNaira(originalPriceKobo),
    buyerCommissionNaira: asNaira(buyerFeeKobo),
    buyerPaysNaira: asNaira(originalPriceKobo + buyerFeeKobo),
    sellerCommissionNaira: asNaira(sellerFeeKobo),
    sellerReceivesNaira: asNaira(originalPriceKobo - sellerFeeKobo),
    platformRevenueNaira: asNaira(buyerFeeKobo + sellerFeeKobo),
  };
}
