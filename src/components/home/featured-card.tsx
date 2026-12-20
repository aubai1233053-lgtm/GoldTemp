"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useState, ViewTransition, type CSSProperties, type FocusEvent } from "react";
import { ArchFrame } from "@/components/motion/arch";
import { Sheen } from "@/components/motion/sheen";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "@/lib/types";

/** Arch width ÷ height. Keep in step with --fs-ratio in src/styles/featured.css. */
export const FEATURED_RATIO = 0.62;
/** Space between the gold hairline and the photo, like the double line of a mihrab niche (px). */
const NICHE_GAP = 6;
/** After the entrance starts: the line has drawn and the photo settled (delay excluded), seconds. */
const SETTLE_AFTER = 2.1;

function pieceText(locale: Locale, piece: PieceDTO) {
  const image = piece.images[0];
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const collection = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
  const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;
  return { image, title, collection, alt };
}

/**
 * Collection and title under the arch's base, in the flat row and the still grid (the vitrine shows the
 * name large above the queue instead). It rises into place once the arch has drawn its line; it carries
 * data-reveal so it is never hidden without JavaScript, and featured.css shows it at once under reduced
 * motion.
 */
function Caption({ collection, title, shown, delay = 0 }: { collection: string | null; title: string; shown: boolean; delay?: number }) {
  return (
    <div className="fs-caption">
      <div className="fs-caption-inner" data-reveal="" data-shown={shown || undefined} style={{ transitionDelay: `${delay}s` }}>
        {collection && <p className="fs-collection">{collection}</p>}
        <h3 className="display fs-title">{title}</h3>
        <span aria-hidden="true" className="fs-rule" />
      </div>
    </div>
  );
}

/** Photo sizes: the card is always laid out at the size of the piece in the light (featured.css --fs-w). */
const SIZES = "(min-width: 112rem) 30rem, (min-width: 64rem) 30vw, (min-width: 40rem) 50vw, 66vw";

/**
 * A piece of the vitrine: pointed arch with a gold niche line. Its place and size are written by the
 * strip (featured-scroll.tsx, one transform on the <li>); it only knows whether it is the piece in the
 * light (`active`: veil lifted, molten hairline, pointer light). Memoised: a change of piece re-renders
 * the two cards whose `active` changed, not all of them.
 */
export const FeaturedCard = memo(function FeaturedCard({
  piece,
  index,
  locale,
  viewLabel,
  active,
  reveal,
  revealDelay,
  eager,
  onKeyboardFocus,
}: {
  piece: PieceDTO;
  index: number;
  locale: Locale;
  viewLabel: string;
  /** The piece in the light. */
  active: boolean;
  /** Arches on screen when the section arrives draw themselves; the rest are already open. */
  reveal: "view" | "none";
  revealDelay: number;
  /** Fetch the photo now (the section is near), even though its card may still be offscreen. */
  eager: boolean;
  onKeyboardFocus: (index: number) => void;
}) {
  const { image, title, collection, alt } = pieceText(locale, piece);
  const [loaded, setLoaded] = useState(!image);
  const [revealed, setRevealed] = useState(false);
  const [settled, setSettled] = useState(reveal === "none");

  // Once the arch has drawn and opened, featured.css drops the reveal's blended light and hot tip.
  useEffect(() => {
    if (!revealed || settled) return;
    const timer = setTimeout(() => setSettled(true), (revealDelay + SETTLE_AFTER) * 1000);
    return () => clearTimeout(timer);
  }, [revealed, settled, revealDelay]);

  const onFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    // Only keyboard focus moves the strip; a mouse click must not scroll the page before navigating.
    if (event.currentTarget.matches(":focus-visible")) onKeyboardFocus(index);
  };

  return (
    <li
      className="fs-card"
      data-active={active || undefined}
      data-open={revealed || reveal === "none" || undefined}
      data-settled={settled || undefined}
      style={{ "--k": index } as CSSProperties}
    >
      <Link
        href={`/${locale}/jewelry/${piece.slug}`}
        className="fs-link group"
        aria-label={title}
        data-cursor="view"
        data-cursor-label={viewLabel}
        onFocus={onFocus}
      >
        <ViewTransition name={`piece-${piece.slug}`} share="morph" default="none">
          <ArchFrame
            className="fs-arch"
            ratio={FEATURED_RATIO}
            gap={NICHE_GAP}
            reveal={reveal}
            delay={revealDelay}
            amount={0.08}
            loaded={loaded}
            onReveal={() => setRevealed(true)}
            overlay={
              <>
                <span aria-hidden="true" className="fs-veil" />
                {active && (
                  <Sheen className="absolute inset-0" intensity={0.85}>
                    {null}
                  </Sheen>
                )}
              </>
            }
          >
            {image && (
              <div className="fs-media">
                <Image
                  src={image.url}
                  alt={alt}
                  fill
                  sizes={SIZES}
                  quality={80}
                  loading={eager ? "eager" : "lazy"}
                  fetchPriority={eager && index > 3 ? "low" : undefined}
                  className="object-cover"
                  onLoad={() => setLoaded(true)}
                  onError={() => setLoaded(true)}
                />
              </div>
            )}
          </ArchFrame>
        </ViewTransition>
        <Caption collection={collection} title={title} shown={revealed} delay={revealDelay + 0.5} />
      </Link>
    </li>
  );
});
