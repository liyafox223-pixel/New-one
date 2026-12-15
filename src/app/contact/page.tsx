import type { Metadata } from "next";
import { Mail, MessageCircle } from "lucide-react";
import { supportEmail, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact JaraGramNET support.",
};

export default function ContactPage() {
  return (
    <section className="page-section">
      <div className="shell narrow-shell">
        <div className="page-heading">
          <span className="eyebrow">We are here to help</span>
          <h1>Contact JaraGramNET</h1>
          <p>For marketplace questions, account support or policy concerns, reach us through one of these channels.</p>
        </div>
        <div className="contact-grid">
          <a className="contact-card" href={`mailto:${supportEmail}`}><Mail size={22} /><span><strong>Email support</strong><small>{supportEmail}</small></span></a>
          <a className="contact-card" href={whatsappUrl} rel="noreferrer" target="_blank"><MessageCircle size={22} /><span><strong>WhatsApp support</strong><small>Chat directly with support</small></span></a>
        </div>
      </div>
    </section>
  );
}
