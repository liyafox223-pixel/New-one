import { formatNaira as formatNairaExact } from "@/lib/money.mjs";

export const siteName = "JaraGramNET";
export const siteDescription =
  "Discover and sell eligible digital products with transparent information on JaraGramNET, an independent Nigerian marketplace.";
export const supportEmail = "makanjuolausmanpelumi9@gmail.com";
export const whatsappUrl = "https://wa.me/2348130576530";

export function siteUrl(path = "/") {
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const base = process.env.NEXT_PUBLIC_SITE_URL ||
    (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return new URL(path, base).toString();
}

export function formatNaira(value: string) {
  return formatNairaExact(value);
}
