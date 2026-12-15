"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  ["Home", "/"],
  ["Marketplace", "/marketplace"],
  ["Categories", "/categories"],
  ["How it works", "/how-it-works"],
  ["Blog", "/blog"],
  ["About us", "/about"],
  ["Contact", "/contact"],
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const mobileNavRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    mobileNavRef.current?.querySelector("a")?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        window.setTimeout(() => menuButtonRef.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function isCurrentPage(href: string) {
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link aria-label="JaraGramNET home" className="brand" href="/">
          <span className="brand-mark">J</span>
          <span>JaraGram<span className="brand-light">NET</span></span>
        </Link>
        <nav aria-label="Main navigation" className="desktop-nav">
          {links.map(([label, href]) => (
            <Link aria-current={isCurrentPage(href) ? "page" : undefined} href={href} key={href}>{label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link className="login-link" href="/login">Log in</Link>
          <Link className="button button-small" href="/sell">Start selling</Link>
          <button
            aria-expanded={open}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-controls="mobile-navigation"
            className="mobile-menu-button"
            onClick={() => setOpen((value) => !value)}
            ref={menuButtonRef}
            type="button"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile navigation" className="mobile-nav" id="mobile-navigation" ref={mobileNavRef}>
          {links.map(([label, href]) => (
            <Link aria-current={isCurrentPage(href) ? "page" : undefined} href={href} key={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
          <Link href="/sell" onClick={() => setOpen(false)}>Start selling</Link>
        </nav>
      )}
    </header>
  );
}
