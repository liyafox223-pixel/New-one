"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Camera, Music2, Play, Send, type LucideIcon } from "lucide-react";

const socials: Array<{ name: string; icon?: LucideIcon; glyph?: string; className: string }> = [
  { name: "Instagram-inspired", icon: Camera, className: "social-instagram" },
  { name: "TikTok-inspired", icon: Music2, className: "social-tiktok" },
  { name: "Facebook-inspired", glyph: "f", className: "social-facebook" },
  { name: "Video", icon: Play, className: "social-youtube" },
  { name: "Messaging", icon: Send, className: "social-telegram" },
  { name: "X-inspired", glyph: "X", className: "social-x" },
];

export function HeroSocials() {
  const reduceMotion = useReducedMotion();
  return (
    <>
      {socials.map(({ name, icon: Icon, glyph, className }, index) => (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: 1, y: 0 }}
          className={`floating-social ${className}`}
          initial={reduceMotion ? false : { opacity: 0, y: 15 }}
          key={name}
          transition={{ delay: reduceMotion ? 0 : 0.12 + index * 0.08, duration: reduceMotion ? 0.01 : 0.45 }}
        >
          {Icon ? <Icon size={21} /> : <span className="floating-social-glyph">{glyph}</span>}
        </motion.div>
      ))}
    </>
  );
}
