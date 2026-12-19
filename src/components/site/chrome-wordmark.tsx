"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { MoltenGold } from "@/components/motion/molten-gold";
import type { Locale } from "@/i18n/config";

/** The brand name as the footer's wordmark (decorative: the name is also in the copyright line). */
const WORDMARK: Record<Locale, { lead?: string; name: string }> = {
  ar: { name: "محمد الخفاجي" },
  en: { lead: "Mohammed", name: "Al-Khafaji" },
};

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * The footer's finale: the house's name in huge display type, filled with live molten gold (the
 * pointer is a lamp over the metal). As the footer scrolls in, the gold pours up into the letters
 * from below, a bright surface riding its level.
 *
 * How the metal fills the letters: MoltenGold's canvas is opaque, so the letters are cut out with
 * blending instead of a mask. Inside an isolated group, white type on black multiplies the canvas
 * (gold inside the glyphs, black around them) and the group is screened onto the footer, where black
 * vanishes. In the light theme the roles flip (black on white, screen, then multiply onto pearl).
 * Real text keeps the browser's own shaping, so Ruqaa joins and the font sizes stay responsive.
 */
export function ChromeWordmark({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const level = useTransform(scrollYProgress, [0.05, 0.92], [0, 1], { clamp: true });
  // Reduced motion: chrome.css overrides these (no clip, no rise, no surface) — not read here, so the
  // server and client markup always match.
  const clipPath = useTransform(level, (v) => (v >= 1 ? "none" : `inset(${round((1 - v) * 100)}% 0 0 0)`));
  const rise = useTransform(level, (v) => `${round((1 - v) * 14)}%`);
  const surfaceY = useTransform(level, (v) => `${round((1 - v) * 100)}%`);
  const surfaceOpacity = useTransform(level, [0, 0.04, 0.8, 1], [0, 1, 0.85, 0]);
  const words = WORDMARK[locale];

  return (
    <div ref={ref} aria-hidden="true" className="chrome-wordmark relative select-none" lang={locale}>
      <motion.div className="chrome-wordmark__rise relative" data-reveal="" style={{ y: rise }}>
        <motion.div className="chrome-wordmark__group" data-reveal="" style={{ clipPath }}>
          <MoltenGold tone="bright" intensity={0.72} speed={0.65} scale={1.35} className="chrome-wordmark__metal" />
          {/* The pour's bright surface: inside the group, so only the letters catch it. */}
          <motion.div className="chrome-wordmark__level pointer-events-none absolute inset-0" style={{ y: surfaceY, opacity: surfaceOpacity }}>
            <span className="chrome-wordmark__surface" />
          </motion.div>
          <p className="chrome-wordmark__ink">
            {words.lead && <span className="chrome-wordmark__lead">{words.lead}</span>}
            <span className="chrome-wordmark__name">{words.name}</span>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
