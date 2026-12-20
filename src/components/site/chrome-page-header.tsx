"use client";

import { useInView } from "motion/react";
import Image from "next/image";
import { Fragment, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArchFrame } from "@/components/motion/arch";
import { useLoaderGate } from "@/components/site/loader-gate";
import type { StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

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

/** A photograph for the niche (decorative: the niche is aria-hidden). */
export type NichePhoto = { url: string };

/**
 * The motif of a page opening without its own photograph: a recessed niche, like the stepped portals
 * of Abbasid Baghdad — three pointed arches set one inside the other. Their gold lines draw up from
 * the feet one after another, outermost first; the innermost opens onto the house's photographs, which
 * then unveil one over another from the foot of the arch, a few seconds apart, and rest on the last
 * (finite: scrolled away, it skips to that rest; see `done`). A soft molten light falls into it from the apex. As the page
 * scrolls the inner arches lag behind the outer one, so the niche seems to deepen: a CSS scroll-driven
 * animation (chrome.css), so it runs off the main thread and holds no scroll subscription; it is
 * switched off while the niche is well off screen (data-off), where Chrome would still restyle it on
 * every scroll frame. (Motion's
 * accelerated useScroll({ target }) caches a ViewTimeline per target element for good, which kept
 * every replaced page's whole DOM alive.)
 * Phones do not show it (chrome.css): the title owns the first screen there and the page's own
 * content follows sooner.
 */
export function ChromeArchMotif({ photos = [] }: { photos?: NichePhoto[] }) {
  const ready = useLoaderGate();
  const ref = useRef<HTMLDivElement>(null);
  // Near the screen (with a margin, so the scroll-driven depth is back on before the niche shows again).
  const near = useInView(ref, { margin: "200px 0px 200px 0px" });
  /** Bit i: photograph i has loaded (or failed). */
  const [settled, setSettled] = useState(0);
  const settle = (i: number) => () => setSettled((m) => m | (1 << i));
  const [play, setPlay] = useState(false);
  /**
   * The photographs' sequence is over and the niche rests on the last one, with no animation left
   * on it. Scrolled away before the end, it skips straight there: a paused CSS animation is still
   * restyled on every scroll frame, a finished one costs nothing.
   */
  const [done, setDone] = useState(false);
  if (play && !near && !done) setDone(true);
  const hasPhotos = photos.length > 0;
  const allSettled = settled === (1 << photos.length) - 1;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("chrome-ph-motif pointer-events-none absolute", hasPhotos && "chrome-ph-motif--photo")}
      style={hasPhotos ? ({ "--chrome-n": photos.length } as CSSProperties) : undefined}
      data-lead={settled & 1 ? "" : undefined}
      data-play={play || undefined}
      data-done={done || undefined}
      data-off={near ? undefined : ""}
      onAnimationEnd={(e) => {
        if (e.animationName === "chrome-niche-settle" && (e.target as Element).closest("[data-last]")) setDone(true);
      }}
    >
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
      <div className="chrome-ph-niche chrome-ph-niche--mid">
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
      </div>
      <div className="chrome-ph-niche chrome-ph-niche--inner">
        <ArchFrame
          className="h-full w-full"
          reveal="load"
          ready={ready}
          loaded={!hasPhotos || allSettled}
          delay={0.5}
          onReveal={hasPhotos ? () => setPlay(true) : undefined}
          outlineClassName="chrome-ph-niche__line chrome-ph-niche__line--inner"
          windowClassName={hasPhotos ? "chrome-ph-motif__window--photo" : "chrome-ph-motif__window"}
          overlay={hasPhotos ? <div className="chrome-ph-motif__veil absolute inset-0" /> : undefined}
        >
          {hasPhotos ? (
            // The photographs lie stacked, the first on top, all painted from the moment the arch
            // opens (it waits for them all, within its own load timeout); each next one "rises" as
            // the one above it is cleared from the foot up (chrome.css). Nothing new is painted
            // later, so no photograph of the sequence lands as a late largest contentful paint.
            <div className="absolute inset-0 isolate">
              {photos.map((photo, i) => (
                <Fragment key={photo.url}>
                  <div
                    className="chrome-ph-photo absolute inset-0"
                    style={{ "--chrome-i": i } as CSSProperties}
                    data-last={i > 0 && i === photos.length - 1 ? "" : undefined}
                  >
                    <Image
                      src={photo.url}
                      alt=""
                      fill
                      sizes="(min-width: 90.5rem) 20.25rem, (min-width: 64rem) 22.5vw, (min-width: 40rem) 29vw, 1px"
                      loading="lazy"
                      className="chrome-ph-photo__img object-cover"
                      onLoad={settle(i)}
                      onError={settle(i)}
                    />
                  </div>
                  {/* Light on the rising edge of the next photograph. */}
                  {i > 0 && <span className="chrome-ph-edge absolute inset-0" style={{ "--chrome-i": i } as CSSProperties} />}
                </Fragment>
              ))}
            </div>
          ) : null}
          <div className="chrome-ph-motif__light absolute inset-0" />
        </ArchFrame>
      </div>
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
      ready={ready}
      loaded={loaded}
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
