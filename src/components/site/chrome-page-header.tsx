"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArchFrame } from "@/components/motion/arch";
import { useLoaderGate } from "@/components/site/loader-gate";
import type { StoredImage } from "@/lib/types";

/**
 * Holds a page opening's entrance (title words, eyebrow, intro) until the intro loader starts to open
 * — at once for returning visitors and client navigations. chrome.css keeps the held parts hidden
 * (with a failsafe), so nothing plays underneath the loader.
 */
export function ChromeHold({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ready = useLoaderGate();
  return (
    <div className={className} style={style} data-chrome-hold={ready ? undefined : ""}>
      {children}
    </div>
  );
}

/**
 * The motif of a page opening without a photograph: a recessed niche, like the stepped portals of
 * Abbasid Baghdad — three pointed arches set one inside the other. Their gold lines draw up from the
 * feet one after another, outermost first, and a soft molten light rises inside the innermost. As
 * the page scrolls the inner arches lag behind the outer one, so the niche seems to deepen.
 * On phones it shrinks to a small hallmark in the top corner, clear of the text (chrome.css).
 */
export function ChromeArchMotif() {
  const ready = useLoaderGate();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  // Percentages of each layer's own height, so the depth scales with the motif (phone or desktop).
  // Reduced motion: chrome.css pins the layers (not read here, so server and client markup match).
  const midY = useTransform(scrollYProgress, [0, 1], ["0%", "7%"]);
  const innerY = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);
  const glow = useTransform(scrollYProgress, [0, 0.8], [1, 0.3]);
  return (
    <div ref={ref} aria-hidden="true" className="chrome-ph-motif pointer-events-none absolute">
      <ArchFrame
        className="chrome-ph-niche chrome-ph-niche--outer"
        reveal="load"
        ready={ready}
        delay={0.05}
        outlineClassName="chrome-ph-niche__line chrome-ph-niche__line--outer"
        windowClassName="chrome-ph-motif__window"
      >
        {null}
      </ArchFrame>
      <motion.div className="chrome-ph-niche chrome-ph-niche--mid" style={{ y: midY }}>
        <ArchFrame
          className="h-full w-full"
          reveal="load"
          ready={ready}
          delay={0.28}
          outlineClassName="chrome-ph-niche__line chrome-ph-niche__line--mid"
          windowClassName="chrome-ph-motif__window"
        >
          {null}
        </ArchFrame>
      </motion.div>
      <motion.div className="chrome-ph-niche chrome-ph-niche--inner" style={{ y: innerY }}>
        <ArchFrame
          className="h-full w-full"
          reveal="load"
          ready={ready}
          delay={0.5}
          outlineClassName="chrome-ph-niche__line chrome-ph-niche__line--inner"
          windowClassName="chrome-ph-motif__window"
        >
          <motion.div className="chrome-ph-motif__light absolute inset-0" style={{ opacity: glow }} />
        </ArchFrame>
      </motion.div>
    </div>
  );
}

/** A page opening's photograph in a tall arch: it unveils upward and settles from a slight zoom, then drifts with scroll. */
export function ChromeBannerArch({ image, alt }: { image: StoredImage; alt: string }) {
  const ready = useLoaderGate();
  const [loaded, setLoaded] = useState(false);
  return (
    <ArchFrame
      className="chrome-ph-arch aspect-[4/5] w-full"
      reveal="load"
      ready={ready && loaded}
      parallax={0.06}
      gap={12}
      outlineClassName="chrome-ph-arch__line"
      overlay={<div aria-hidden="true" className="chrome-ph-arch__veil pointer-events-none absolute inset-0" />}
    >
      <Image
        src={image.url}
        alt={alt}
        fill
        preload
        sizes="(min-width: 64rem) 38vw, (min-width: 40rem) 70vw, 86vw"
        quality={80}
        className="object-cover"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </ArchFrame>
  );
}
