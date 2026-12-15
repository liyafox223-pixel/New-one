import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  LockKeyhole,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { categories } from "@/lib/categories";
import { HeroSocials } from "@/components/hero-socials";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div aria-hidden="true" className="hero-glow hero-glow-one" />
        <div aria-hidden="true" className="hero-glow hero-glow-two" />
        <div className="shell hero-layout">
          <div className="hero-copy">
            <div className="hero-kicker"><span /> A marketplace built around trust</div>
            <h1>Your Trusted<br /><span>Digital Marketplace</span></h1>
            <p>Discover and sell eligible digital products with clear information, transparent pricing and a more considered marketplace experience.</p>
            <div className="hero-actions">
              <Link className="button button-light" href="/marketplace">Explore marketplace <ArrowRight size={17} /></Link>
              <Link className="button button-glass" href="/sell">Start selling for free</Link>
            </div>
            <div className="hero-assurance">
              <span className="assurance-icon"><ShieldCheck size={16} /></span>
              <span>Clear pricing <i /> Reviewed listings <i /> Browse without an account</span>
            </div>
          </div>
          <div aria-label="Illustration of digital marketplace products and seller tools" className="hero-art" role="img">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <HeroSocials />
            <div aria-hidden="true" className="coin coin-one">₦</div>
            <div aria-hidden="true" className="coin coin-two">✦</div>
            <div aria-hidden="true" className="hero-bag"><ShoppingBag size={36} /></div>
            <div aria-hidden="true" className="phone-shadow" />
            <div aria-hidden="true" className="phone">
              <div className="phone-speaker" />
              <div className="phone-screen">
                <div className="phone-topline"><span>jara<span>gram</span></span><span className="phone-dot" /></div>
                <div className="phone-image"><div className="phone-image-orb" /><div className="phone-image-label">DIGITAL<br />GOODS</div></div>
                <div className="phone-product-title">Find your next<br />digital opportunity</div>
                <div className="phone-product-line"><span /><span /></div>
                <div className="phone-product-price">Explore products <ArrowDownRight size={12} /></div>
              </div>
            </div>
            <div aria-hidden="true" className="trust-card">
              <span className="trust-card-icon"><LockKeyhole size={18} /></span>
              <span><strong>Designed for clarity</strong><small>Review details before deciding</small></span>
              <BadgeCheck className="trust-badge" size={18} />
            </div>
            <div aria-hidden="true" className="hero-ring" />
          </div>
        </div>
        <div className="shell hero-bottom">
          <span>Built for confident digital trade</span>
          <span className="hero-scroll">Discover more <ArrowDownRight size={15} /></span>
        </div>
      </section>

      <section className="section categories-section">
        <div className="shell">
          <div className="section-heading">
            <div><span className="eyebrow">Explore the marketplace</span><h2>Find your corner<br />of the digital world.</h2></div>
            <Link className="text-link" href="/categories">View all categories <ArrowRight size={16} /></Link>
          </div>
          <div className="category-grid">
            {categories.slice(0, 6).map(({ name, slug, description, icon: Icon }, index) => (
              <Link className="category-card" href={`/categories/${slug}`} key={slug}>
                <span className={`category-icon category-tone-${index + 1}`}><Icon size={23} strokeWidth={1.8} /></span>
                <span className="category-card-copy"><strong>{name}</strong><small>{description}</small></span>
                <ArrowRight className="category-arrow" size={17} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section trust-section">
        <div className="shell trust-layout">
          <div>
            <span className="eyebrow eyebrow-light">A clearer way to trade</span>
            <h2>Confidence at every step.</h2>
            <p>Know what you are paying, understand how a transaction works, and find the right support when you need it.</p>
            <Link className="button button-light" href="/how-it-works">How it works <ArrowRight size={17} /></Link>
          </div>
          <div className="trust-points">
            <article><span><BadgeCheck size={20} /></span><div><h3>Transparent pricing</h3><p>Review the listing price and applicable fees before you decide.</p></div></article>
            <article><span><ShieldCheck size={20} /></span><div><h3>Careful moderation</h3><p>Listings are reviewed before publication and remain subject to relevant platform rules.</p></div></article>
            <article><span><LockKeyhole size={20} /></span><div><h3>Privacy matters</h3><p>Browse freely. You do not need an account just to explore.</p></div></article>
          </div>
        </div>
      </section>

      <section className="section seller-cta">
        <div className="shell seller-cta-card">
          <div><span className="eyebrow">For sellers</span><h2>Make room for your next opportunity.</h2><p>Build your storefront and share eligible digital products with a community ready to discover them.</p></div>
          <Link className="button" href="/sell">Start selling for free <ArrowRight size={17} /></Link>
          <div aria-hidden="true" className="seller-cta-decoration"><ShoppingBag size={68} /></div>
        </div>
      </section>
    </>
  );
}
