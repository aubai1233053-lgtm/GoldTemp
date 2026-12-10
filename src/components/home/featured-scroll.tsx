"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Eyebrow } from "@/components/ui/typography";
import { dirOf, pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { PieceDTO } from "@/lib/types";

type FeaturedScrollProps = {
  locale: Locale;
  t: Dictionary;
  pieces: PieceDTO[];
};

/**
 * Sticky horizontal gallery: vertical scroll drives the jewelry strip sideways.
 * Travel is measured so the strip stops exactly when the last card is fully in view.
 */
export function FeaturedScroll({ locale, t, pieces }: FeaturedScrollProps) {
  const reduce = useReducedMotion();
  if (pieces.length === 0) return null;
  if (reduce) return <FeaturedFallback locale={locale} t={t} pieces={pieces} />;
  return <FeaturedScrub locale={locale} t={t} pieces={pieces} />;
}

function FeaturedScrub({ locale, t, pieces }: FeaturedScrollProps) {
  const containerRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxTravel, setMaxTravel] = useState(0);
  const travelMv = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const next = Math.max(0, track.scrollWidth - viewport.clientWidth);
      setMaxTravel(next);
      travelMv.set(next);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pieces.length, travelMv]);

  // Scroll down → the strip slides toward its start edge (left in LTR, right in RTL, where the
  // first card sits on the right), ending exactly when the last card is in view.
  const direction = dirOf(locale) === "rtl" ? 1 : -1;
  const xPx = useTransform([scrollYProgress, travelMv], ([progress, travel]) => {
    return direction * (progress as number) * (travel as number);
  });
  const progressWidth = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  // Scroll runway ≈ sticky viewport + exact pixel travel of the strip.
  const sectionHeight = `calc(100svh + ${Math.max(maxTravel, 1)}px + 20vh)`;

  return (
    <section ref={containerRef} aria-labelledby="pieces-title" className="relative bg-ink-2" style={{ height: sectionHeight }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div className="shell relative z-10 shrink-0 pt-24 sm:pt-28">
          <div className="max-w-2xl">
            <Eyebrow index={3}>{t.home.piecesEyebrow}</Eyebrow>
            <h2 id="pieces-title" className="display mt-4 text-4xl text-ivory sm:mt-5 sm:text-5xl xl:text-6xl">
              {t.home.piecesTitle}
            </h2>
            <p className="mt-4 max-w-md text-base leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">
              {t.home.piecesText}
            </p>
          </div>
        </div>

        <div ref={viewportRef} className="relative mt-8 min-h-0 flex-1 overflow-hidden sm:mt-10">
          <div className="flex h-full items-center">
            <motion.div
              ref={trackRef}
              style={{ x: xPx }}
              className="flex gap-4 ps-[max(1.25rem,calc((100vw-92rem)/2+1.25rem))] pe-[max(1.25rem,calc((100vw-92rem)/2+1.25rem))] sm:gap-5 sm:ps-[max(2rem,calc((100vw-92rem)/2+2rem))] sm:pe-[max(2rem,calc((100vw-92rem)/2+2rem))]"
            >
              {pieces.map((piece, i) => {
                const image = piece.images[0];
                const title = pick(locale, piece.titleAr, piece.titleEn);
                const category = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
                const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;

                return (
                  <Link
                    key={piece.id}
                    href={`/${locale}/jewelry/${piece.slug}`}
                    className="group relative h-[min(58svh,32rem)] w-[72vw] shrink-0 overflow-hidden bg-ink sm:w-[38vw] lg:w-[26vw]"
                  >
                    <div className="absolute inset-0 overflow-hidden">
                      {image && (
                        <Image
                          src={image.url}
                          alt={alt}
                          fill
                          sizes="(min-width: 1024px) 26vw, (min-width: 640px) 38vw, 72vw"
                          quality={80}
                          className="object-cover transition-transform duration-[1.1s] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.06] motion-reduce:transition-none"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-ink/0 transition-colors duration-700 group-hover:bg-ink/50"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_oklab,var(--color-gold)_22%,var(--color-ink))] via-ink/30 to-transparent opacity-70 transition-opacity duration-700 group-hover:opacity-100 touch:opacity-100"
                      />
                      <span className="absolute top-5 start-5 z-[1] font-sans text-[0.65rem] tracking-[0.18em] text-ivory/70 tabular-nums uppercase transition-colors duration-500 group-hover:text-gold">
                        {i + 1}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 z-[1] p-5 sm:p-6">
                      {category && (
                        <p className="eyebrow translate-y-1 text-[0.62rem] text-gold-light/90 opacity-80 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 touch:translate-y-0 touch:opacity-100 [:lang(ar)_&]:text-xs">
                          {category}
                        </p>
                      )}
                      <h3 className="mt-2 font-display text-2xl text-ivory transition-colors duration-500 group-hover:text-gold-light sm:text-3xl [:lang(ar)_&]:text-xl">
                        {title}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="mt-3 block h-px w-0 bg-gold transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-10 touch:w-10"
                      />
                    </div>
                  </Link>
                );
              })}
            </motion.div>
          </div>
        </div>

        <div className="shell relative z-10 shrink-0 pb-7 pt-5">
          <div className="h-px w-full overflow-hidden bg-line">
            <motion.div style={{ width: progressWidth }} className="h-full origin-left bg-gold rtl:origin-right" />
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedFallback({ locale, t, pieces }: FeaturedScrollProps) {
  return (
    <section aria-labelledby="pieces-title" className="relative overflow-hidden bg-ink-2 py-24 sm:py-32">
      <div className="shell relative">
        <div className="max-w-2xl">
          <Eyebrow index={3}>{t.home.piecesEyebrow}</Eyebrow>
          <h2 id="pieces-title" className="display mt-5 text-4xl text-ivory sm:text-5xl">
            {t.home.piecesTitle}
          </h2>
          <p className="mt-4 max-w-md text-base leading-[1.75] text-mist">{t.home.piecesText}</p>
        </div>
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {pieces.map((piece, i) => {
            const image = piece.images[0];
            const title = pick(locale, piece.titleAr, piece.titleEn);
            const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;
            return (
              <li key={piece.id}>
                <Link href={`/${locale}/jewelry/${piece.slug}`} className="group block">
                  <div className="frame relative aspect-[4/5]">
                    {image && (
                      <Image src={image.url} alt={alt} fill sizes="(min-width:1024px) 18vw, 45vw" className="object-cover" />
                    )}
                    <span className="absolute top-4 start-4 font-sans text-[0.65rem] tracking-[0.16em] text-ivory/80 tabular-nums">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-ivory">{title}</h3>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
