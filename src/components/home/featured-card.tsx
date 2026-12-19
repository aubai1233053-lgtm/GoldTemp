"use client";

import { motion, type MotionValue } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState, ViewTransition, type CSSProperties, type FocusEvent } from "react";
import { ArchFrame, ArchImage } from "@/components/motion/arch";
import { Sheen } from "@/components/motion/sheen";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Arch width ÷ height. Keep in step with --fs-ratio in src/styles/featured.css. */
export const FEATURED_RATIO = 0.62;
/** Space between the gold hairline and the photo, like the double line of a mihrab niche (px). */
const NICHE_GAP = 6;

/** Motion values the strip writes for each card every frame (lamp light, veil, window parallax). */
export type FeaturedCardMotion = {
  /** 0…1: how directly the lamp lights this piece (drives the hairline colour via --lit). */
  lit: MotionValue<number>;
  /** Opacity of the veil over the photo when the piece is out of the light. */
  veil: MotionValue<number>;
  /** Opacity of the caption. */
  caption: MotionValue<number>;
  /** Horizontal drift of the photo inside its arch, px. */
  shift: MotionValue<number>;
};

function pieceText(locale: Locale, piece: PieceDTO) {
  const image = piece.images[0];
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const collection = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
  const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;
  return { image, title, collection, alt };
}

/**
 * Collection and title under the arch's base. `shown` (animated cards only): the caption rises into
 * place once the arch has drawn its line, as the last beat of the unveil; it carries data-reveal so it
 * is never hidden without JavaScript.
 */
function Caption({
  collection,
  title,
  style,
  shown,
  delay = 0,
}: {
  collection: string | null;
  title: string;
  style?: CSSProperties | object;
  shown?: boolean;
  delay?: number;
}) {
  const animated = shown !== undefined;
  return (
    <motion.div className="fs-caption" style={style}>
      <div
        className="fs-caption-inner"
        data-reveal={animated || undefined}
        data-shown={!animated || shown || undefined}
        style={animated ? { transitionDelay: `${delay}s` } : undefined}
      >
        {collection && <p className="fs-collection">{collection}</p>}
        <h3 className="display fs-title">{title}</h3>
        <span aria-hidden="true" className="fs-rule" />
      </div>
    </motion.div>
  );
}

/** Photo sizes: the media layer is 16% wider than the arch (it drifts inside it). */
const SIZES = "(min-width: 112rem) 33rem, (min-width: 64rem) 28rem, (min-width: 40rem) 54vw, 88vw";

/** A piece in the moving strip: pointed arch with a gold niche line, caption under its base. */
export function FeaturedCard({
  piece,
  index,
  locale,
  viewLabel,
  motionValues,
  skew,
  revealDelay,
  eager,
  onKeyboardFocus,
}: {
  piece: PieceDTO;
  index: number;
  locale: Locale;
  viewLabel: string;
  motionValues: FeaturedCardMotion;
  skew: MotionValue<number>;
  revealDelay: number;
  /** Fetch the photo now (the section is near), even though its card is still clipped offscreen. */
  eager: boolean;
  onKeyboardFocus: (index: number) => void;
}) {
  const { image, title, collection, alt } = pieceText(locale, piece);
  const [loaded, setLoaded] = useState(!image);
  const [revealed, setRevealed] = useState(false);

  const onFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    // Only keyboard focus moves the strip; a mouse click must not scroll the page before navigating.
    if (event.currentTarget.matches(":focus-visible")) onKeyboardFocus(index);
  };

  return (
    <motion.li
      className="fs-card"
      data-odd={index % 2 === 1 || undefined}
      style={{ "--lit": motionValues.lit } as unknown as CSSProperties}
    >
      <Link
        href={`/${locale}/jewelry/${piece.slug}`}
        className="fs-link group"
        data-cursor="view"
        data-cursor-label={viewLabel}
        onFocus={onFocus}
      >
        <motion.div className="fs-sway" style={{ skewX: skew }}>
          <ViewTransition name={`piece-${piece.slug}`} share="morph" default="none">
            <ArchFrame
              className="fs-arch"
              ratio={FEATURED_RATIO}
              gap={NICHE_GAP}
              delay={revealDelay}
              amount={0.08}
              ready={loaded}
              onReveal={() => setRevealed(true)}
              overlay={
                <>
                  <motion.span aria-hidden="true" className="fs-veil" style={{ opacity: motionValues.veil }} />
                  <Sheen className="absolute inset-0" intensity={0.85}>
                    {null}
                  </Sheen>
                </>
              }
            >
              {image && (
                <motion.div className="fs-media" style={{ x: motionValues.shift }}>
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
                </motion.div>
              )}
            </ArchFrame>
          </ViewTransition>
        </motion.div>
        <Caption
          collection={collection}
          title={title}
          style={{ opacity: motionValues.caption }}
          shown={revealed}
          delay={revealDelay + 0.5}
        />
      </Link>
    </motion.li>
  );
}

/** The same piece, standing still (reduced motion): no entrance, no lamp, no sway. */
export function FeaturedStaticCard({
  piece,
  locale,
  viewLabel,
  className,
}: {
  piece: PieceDTO;
  locale: Locale;
  viewLabel: string;
  className?: string;
}) {
  const { image, title, collection, alt } = pieceText(locale, piece);
  return (
    <li className={cn("fs-card-static", className)}>
      <Link
        href={`/${locale}/jewelry/${piece.slug}`}
        className="fs-link group"
        data-cursor="view"
        data-cursor-label={viewLabel}
      >
        <ViewTransition name={`piece-${piece.slug}`} share="morph" default="none">
          {image ? (
            <ArchImage
              src={image.url}
              alt={alt}
              sizes="(min-width: 64rem) 18vw, (min-width: 40rem) 30vw, 46vw"
              className="fs-arch"
              ratio={FEATURED_RATIO}
              gap={NICHE_GAP}
              reveal="none"
            />
          ) : (
            <ArchFrame className="fs-arch" ratio={FEATURED_RATIO} gap={NICHE_GAP} reveal="none">
              {null}
            </ArchFrame>
          )}
        </ViewTransition>
        <Caption collection={collection} title={title} />
      </Link>
    </li>
  );
}
