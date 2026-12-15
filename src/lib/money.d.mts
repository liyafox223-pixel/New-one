export function parseNairaToKobo(value: string): bigint;
export function formatNaira(value: string): string;
export function calculateCommissions(
  originalPriceNaira: string,
  buyerRateBps?: number,
  sellerRateBps?: number,
): {
  originalPriceNaira: string;
  buyerCommissionNaira: string;
  buyerPaysNaira: string;
  sellerCommissionNaira: string;
  sellerReceivesNaira: string;
  platformRevenueNaira: string;
};
