"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState, useSyncExternalStore, ViewTransition, type CSSProperties } from "react";
import { Expand } from "lucide-react";
import { Lightbox, type LightboxItem } from "@/components/gallery/lightbox";
import { ArchFrame } from "@/components/motion/arch";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { Loupe } from "@/components/motion/loupe";
import { useI18n } from "@/components/providers";
import { format } from "@/i18n/format";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};
const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

/**
 * How this gallery came to be on screen, decided once at mount and written to data-arrival (the
 * entrance itself is CSS, piece.css "First screen", so it never waits for hydration):
 * - "hydrate": server HTML on a full page load — the niche draws and unveils as soon as it is painted,
 *   or, on a first visit, the moment the intro loader starts opening.
 * - "morph": a client navigation from a page that shows a photo linking here (a piece card), so the
 *   shared-element view transition carries that photo into the niche: it must already be in place.
 * - "navigate": any other client navigation (previous / next, streamed in after the skeleton) — the
 *   niche draws and unveils at once.
 */
type Arrival = "hydrate" | "morph" | "navigate";

function detectArrival(clientMount: boolean, href: string | null): Arrival {
  if (!clientMount) return "hydrate";
  if (!href || typeof document === "undefined" || !("startViewTransition" in document)) return "navigate";
  // Rendered during the navigation, before commit: the previous page is still in the document. The
  // view transition only pairs photos that are on screen, so only a visible one counts.
  const vh = window.innerHeight;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (link.getAttribute("href") !== href || link.closest("[data-piece-neighbour]")) continue;
    const img = link.querySelector("img");
    const box = img?.getBoundingClientRect();
    if (box && box.width > 0 && box.bottom > 0 && box.top < vh) return "morph";
  }
  return "navigate";
}

/** Small loupe glyph for the hint line. */
function LoupeGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <circle cx="7" cy="7" r="4.6" />
      <path d="m10.4 10.4 3.6 3.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The piece's photographs: the active one stands in a tall pointed arch (a niche with its own lamp)
 * under a jeweler's loupe, the others wait as mini arches beside it (below it on phones) with a molten
 * bead marking the active one. Switching crossfades with a slight settle; the photo or "View
 * fullscreen" opens the lightbox. The niche carries the shared view-transition name piece-{slug}, so a
 * piece card's photo morphs into it.
 */
export function PieceGallery({ items, slug }: { items: LightboxItem[]; slug?: string }) {
  const { t, locale } = useI18n();
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const fine = useFinePointer();
  const clientMount = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [arrival] = useState<Arrival>(() => detectArrival(clientMount, slug ? `/${locale}/jewelry/${slug}` : null));
  const current = items[active];
  if (!current) return null;

  const open = () => setLightbox(active);
  const multiple = items.length > 1;

  // The frame itself is static (reveal="none": in the server HTML, ready for the morph); its outline
  // draw, unveil, molten gleam and settle are CSS keyframes keyed to data-arrival (piece.css).
  const frame = (
    <ArchFrame
      className="piece-arch aspect-[4/5] w-full"
      gap={12}
      reveal="none"
      parallax={0.05}
      overlay={<span aria-hidden="true" className="piece-gleam" />}
    >
      {/* Mouse convenience: the photo opens the viewer too. Keyboard and screen readers use the button below. */}
      <div className="piece-photo" onClick={open}>
        <Loupe src={current.src} zoom={2.6} size={210}>
          <AnimatePresence initial={false}>
            <motion.div
              key={current.id}
              className="absolute inset-0"
              // The new photo fades in above the old one, which holds still underneath until it is
              // covered: a crossfade with no dip into the dark of the niche.
              initial={{ opacity: 0, scale: 1.07, zIndex: 2 }}
              animate={{ opacity: 1, scale: 1, zIndex: 2 }}
              exit={{ opacity: 1, zIndex: 1, transition: { duration: 1, zIndex: { duration: 0 } } }}
              transition={{ duration: 1, ease: EASE_LUXE }}
            >
              <Image
                src={current.src}
                alt={current.alt}
                fill
                preload={active === 0}
                sizes="(min-width: 1024px) 46vw, 100vw"
                quality={90}
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </Loupe>
      </div>
    </ArchFrame>
  );

  return (
    <div className={cn("piece-gallery", multiple && "has-thumbs")} data-arrival={arrival}>
      <div className="piece-stage">
        <div aria-hidden="true" className="piece-halo" />
        {slug ? (
          <ViewTransition name={`piece-${slug}`} share="morph" default="none">
            {frame}
          </ViewTransition>
        ) : (
          frame
        )}
      </div>

      {multiple && (
        <ul className="piece-thumbs">
          {items.map((item, i) => (
            <li key={item.id} style={{ "--i": i } as CSSProperties}>
              <button
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                aria-label={format(t.piece.photo, { n: i + 1, total: items.length })}
                aria-current={i === active ? "true" : undefined}
                className="piece-thumb"
              >
                <span className="piece-thumb-img arch-mask">
                  <Image src={item.src} alt="" fill sizes="64px" quality={70} className="object-cover" />
                </span>
                {i === active && (
                  <motion.span
                    layoutId="piece-thumb-indicator"
                    className="piece-thumb-indicator"
                    transition={{ type: "spring", stiffness: 340, damping: 32 }}
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="piece-controls">
        {fine && (
          <p className="piece-hint" aria-hidden="true">
            <LoupeGlyph />
            {t.ui.zoomHint}
          </p>
        )}
        <button
          type="button"
          onClick={open}
          className="piece-fullscreen link-line"
          aria-label={`${t.piece.viewFullscreen}: ${current.alt}`}
        >
          <Expand className="size-4" strokeWidth={1.4} aria-hidden="true" />
          {t.piece.viewFullscreen}
        </button>
      </div>

      {current.caption && <p className="piece-caption text-sm text-mist">{current.caption}</p>}

      <Lightbox items={items} index={lightbox} onIndexChange={setLightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
