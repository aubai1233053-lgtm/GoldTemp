"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { BrandMark } from "@/components/brand/logo";
import { ArchFrame, archPath, archSpring } from "@/components/motion/arch";
import { Sheen } from "@/components/motion/sheen";
import { useLoaderGate } from "@/components/site/loader-gate";
import { cn } from "@/lib/utils";

/**
 * The two halves of an arch filling a w × h box, each running from its bottom corner up to the apex, in
 * px. Built from archPath() (same geometry as the photo's mask and the ArchFrame outline), whose
 * commands are fixed: M L C C (left half, apex last) C C L Z (right half).
 */
function archHalves(w: number, h: number): [string, string] {
  const nums = (archPath(0, archSpring(w, h)).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  if (pts.length < 8) return ["", ""];
  const f = (v: number) => (Math.round(v * 100) / 100).toString();
  const half = (mirror: boolean) => {
    const p = (i: number) => `${f((mirror ? 1 - pts[i][0] : pts[i][0]) * w)},${f(pts[i][1] * h)}`;
    return `M${p(0)} L${p(1)} C${p(2)} ${p(3)} ${p(4)} C${p(5)} ${p(6)} ${p(7)}`;
  };
  return [half(false), half(true)];
}

/**
 * Outer gold line around the card's arch. Invisible at rest; on hover / keyboard focus of the card link
 * both halves draw from the base corners up to the apex, where the brand's rhombus settles like a
 * keystone (CSS in catalog.css). Measured in px so the stroke stays a true hairline at any size.
 */
function HoverLine({ gild = false }: { gild?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const leftRef = useRef<SVGPathElement>(null);
  const rightRef = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = (w: number, h: number) => {
      if (w < 4 || h < 4) return;
      const [l, r] = archHalves(w, h);
      svg.setAttribute("viewBox", `0 0 ${Math.round(w * 100) / 100} ${Math.round(h * 100) / 100}`);
      leftRef.current?.setAttribute("d", l);
      rightRef.current?.setAttribute("d", r);
    };
    const box = svg.getBoundingClientRect();
    update(box.width, box.height);
    const ro = new ResizeObserver(([entry]) => {
      const size = entry.borderBoxSize?.[0];
      if (size) update(size.inlineSize, size.blockSize);
      else update(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  return (
    <span aria-hidden="true" className="pc-line" data-gild={gild || undefined}>
      <svg ref={svgRef} className="pc-line-svg" focusable="false" preserveAspectRatio="none">
        <path ref={leftRef} pathLength={1} />
        <path ref={rightRef} pathLength={1} />
      </svg>
      <span className="pc-keystone" />
    </span>
  );
}

type PieceCardArchProps = {
  slug: string;
  src: string | null;
  alternate?: string;
  alt: string;
  sizes: string;
  eager?: boolean;
  /** Seconds before the arch draws and opens (staggers a row of cards). */
  delay?: number;
  /**
   * "reveal" (default): the arch draws and opens when it scrolls into view. "arrive": the piece is
   * landing in a filtered result in front of the visitor — no wait for the scroll reveal or the photo:
   * the arch is simply there, the photo fades up as it loads and one band of light runs round the
   * outer line. A card that has already opened keeps its state either way.
   */
  entrance?: "reveal" | "arrive";
  /**
   * While set, one band of light runs round the outer line — again each time the value changes (the
   * catalogue bumps it once per settled filter / search result, so the pieces in front catch the light
   * once, not on every keystroke).
   */
  gildKey?: number;
};

/**
 * The card's photograph in a pointed arch: the gold outline draws and the photo rises when the card
 * enters the viewport (once), a pointer-following light plays on the photo, and an outer line draws on
 * hover. Wrapped in the shared view transition `piece-${slug}` so it morphs into the piece page photo.
 * Tells its card (`.piece-card`) when it opens, so the caption settles after the photo.
 */
export function PieceCardArch({
  slug,
  src,
  alternate,
  alt,
  sizes,
  eager = false,
  delay = 0,
  entrance = "reveal",
  gildKey,
}: PieceCardArchProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(!src);
  // First visit: the intro loader covers the page — hold the entrance (a real hold) until it opens.
  const gate = useLoaderGate();
  const [revealed, setRevealed] = useState(false);
  // Latched: once a card has arrived it stays put (switching back would replay an entrance).
  const [instant, setInstant] = useState(entrance === "arrive");
  if (!instant && !revealed && entrance === "arrive") setInstant(true);

  const markShown = () => {
    setRevealed(true);
    rootRef.current?.closest(".piece-card")?.setAttribute("data-shown", "");
  };

  useLayoutEffect(() => {
    if (!instant) return;
    const card = rootRef.current?.closest(".piece-card");
    card?.setAttribute("data-arrive", "");
    card?.setAttribute("data-shown", "");
  }, [instant]);

  return (
    <ViewTransition name={`piece-${slug}`} share="morph" default="none">
      <div ref={rootRef} className="pc-arch">
        <ArchFrame
          key={instant ? "instant" : "reveal"}
          className="arch-hover-zoom aspect-[3/4] w-full"
          reveal={instant ? "none" : "view"}
          delay={delay}
          parallax={0.05}
          amount={0.12}
          ready={gate}
          loaded={loaded}
          onReveal={markShown}
          windowClassName="pc-window"
          overlay={
            src ? (
              <Sheen className="absolute inset-0" intensity={0.55}>
                <span className="pc-veil" />
              </Sheen>
            ) : null
          }
        >
          {src ? (
            <Image
              src={src}
              alt={alt}
              fill
              sizes={sizes}
              quality={80}
              loading={eager ? "eager" : undefined}
              fetchPriority={eager ? "high" : undefined}
              className={cn("object-cover", instant && "pc-img", instant && !loaded && "pc-img-pending")}
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
            />
          ) : (
            <span className="absolute inset-x-0 bottom-[14%] mx-auto block size-16 opacity-40">
              <BrandMark />
            </span>
          )}
          {alternate && <Image src={alternate} alt="" fill sizes={sizes} quality={80} className="pc-alternate object-cover" />}
        </ArchFrame>
        <HoverLine key={gildKey ?? "rest"} gild={gildKey !== undefined} />
      </div>
    </ViewTransition>
  );
}
