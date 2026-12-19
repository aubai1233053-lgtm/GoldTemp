"use client";

import Image from "next/image";
import { useState, type CSSProperties, type ReactNode } from "react";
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
 * The arch motif behind a page opening without a photograph: a tall pointed arch at the end side, its
 * gold outline drawing up from both feet while a soft molten light rises inside it, like a lit niche.
 */
export function ChromeArchMotif() {
  const ready = useLoaderGate();
  return (
    <div aria-hidden="true" className="chrome-ph-motif pointer-events-none absolute">
      <ArchFrame
        className="aspect-[3/4] w-full"
        reveal="load"
        ready={ready}
        delay={0.1}
        gap={18}
        outlineClassName="chrome-ph-motif__line"
        windowClassName="chrome-ph-motif__window"
      >
        <div className="chrome-ph-motif__light absolute inset-0" />
      </ArchFrame>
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
