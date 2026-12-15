import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { supportEmail, whatsappUrl } from "@/lib/site";

export function SiteFooter() {
  return (
    <>
      <a
        aria-label="Contact JaraGramNET support on WhatsApp"
        className="whatsapp-float"
        href={whatsappUrl}
        rel="noreferrer"
        target="_blank"
      >
        <ArrowUpRight size={19} />
        <span>WhatsApp support</span>
      </a>
      <footer className="site-footer">
        <div className="shell footer-grid">
          <div className="footer-brand">
            <Link className="brand brand-footer" href="/">
              <span className="brand-mark">J</span>
              <span>JaraGram<span className="brand-light">NET</span></span>
            </Link>
            <p>Discover and trade digital products with clarity and care.</p>
            <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
          </div>
          <div>
            <h2>Explore</h2>
            <Link href="/marketplace">Marketplace</Link>
            <Link href="/categories">Categories</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/messages">Messages</Link>
          </div>
          <div>
            <h2>Sell with us</h2>
            <Link href="/sell">Start selling</Link>
            <Link href="/seller-guidelines">Seller guidelines</Link>
            <Link href="/buyer-guidelines">Buyer guidelines</Link>
          </div>
          <div>
            <h2>Information</h2>
            <Link href="/about">About us</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/refund-policy">Refund policy</Link>
            <Link href="/dispute-policy">Dispute policy</Link>
          </div>
        </div>
        <div className="shell footer-bottom">
          <span>© {new Date().getFullYear()} JaraGramNET. Independent marketplace.</span>
          <span>Not affiliated with any social media platform.</span>
        </div>
      </footer>
    </>
  );
}
