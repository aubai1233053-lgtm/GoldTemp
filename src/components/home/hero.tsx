"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useI18n } from "@/components/providers";
import type { StoredImage } from "@/lib/types";
import { cn, splitEmphasis } from "@/lib/utils";

type HeroProps = {
  title: string;
  description: string;
  image: StoredImage | null;
  imageAlt: string;
};

/** Splits the headline into words (keeping *emphasis*) so each word can rise from a mask. */
function useHeadlineWords(title: string) {
  const words: { word: string; em: boolean }[] = [];
  for (const part of splitEmphasis(title)) {
    for (const word of part.text.split(/\s+/).filter(Boolean)) words.push({ word, em: part.em });
  }
  return words;
}

export function Hero({ title, description, image, imageAlt }: HeroProps) {
  const { locale, t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const words = useHeadlineWords(title);
  const isAr = locale === "ar";

  return (
    <section ref={ref} aria-labelledby="hero-title" className="grain relative isolate flex min-h-[100svh] items-end overflow-hidden bg-ink">
      {/* Photography */}
      <motion.div style={{ y: imageY }} className="absolute inset-0 -z-10">
        {image ? (
          /* Mirrored in RTL so the jewel sits opposite the headline instead of under it */
          <div className="absolute inset-0 sm:rtl:-scale-x-100">
          <Image
            src={image.url}
            alt={imageAlt}
            fill
            preload
            sizes="100vw"
            quality={80}
            className="animate-hero-zoom object-cover object-[80%_center] brightness-[1.2] contrast-[1.06] sm:object-[72%_center]"
          />
          </div>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,#2a2317,#0b0b0b_65%)]" />
        )}
      </motion.div>

      {/* Light-control overlays for legibility */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/85 via-ink/25 to-transparent rtl:bg-gradient-to-l" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-transparent to-ink/30" />
      {/* On phones the text sits over the jewel, so the photograph steps back */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/20 sm:hidden" />

      <motion.div style={{ y: contentY, opacity: contentOpacity }} className="shell relative z-10 pb-28 pt-40 sm:pb-32 lg:pb-36">
        <div className="max-w-4xl lg:max-w-[52%]">
          <p className="animate-fade-up flex items-center gap-4" style={{ animationDelay: "0.3s" }}>
            <span className="block h-px w-12 origin-left animate-draw bg-gold rtl:origin-right" style={{ animationDelay: "0.4s" }} aria-hidden="true" />
            <span className="eyebrow text-gold-light">{isAr ? t.brand.name : t.brand.name.toUpperCase()}</span>
          </p>

          <h1
            id="hero-title"
            className={cn(
              "display mt-8 text-ivory",
              isAr ? "text-[2.9rem] leading-[1.3] xs:text-6xl sm:text-7xl lg:text-[5.6rem]" : "text-[3.4rem] xs:text-7xl sm:text-8xl lg:text-[8.5rem]",
            )}
          >
            <span className="sr-only">{title.replace(/\*/g, "")}</span>
            <span aria-hidden="true">
              {words.map((w, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <span
                    className={cn("inline-block animate-rise", w.em && "text-gilded italic [:lang(ar)_&]:not-italic")}
                    style={{ animationDelay: `${0.45 + i * 0.09}s` }}
                  >
                    {w.word}
                  </span>
                  {i < words.length - 1 && <span className="inline-block">&nbsp;</span>}
                </span>
              ))}
            </span>
          </h1>

          <p
            className="animate-fade-up mt-8 max-w-xl text-base leading-relaxed text-ivory/80 sm:text-lg [:lang(ar)_&]:text-lg [:lang(ar)_&]:sm:text-xl"
            style={{ animationDelay: `${0.7 + words.length * 0.09}s` }}
          >
            {description}
          </p>

          <div
            className="animate-fade-up mt-11 flex flex-col gap-4 xs:flex-row xs:flex-wrap xs:items-center"
            style={{ animationDelay: `${0.9 + words.length * 0.09}s` }}
          >
            <Link href={`/${locale}/collections`} className="btn btn-gold">
              {t.hero.explore}
            </Link>
            <Link href={`/${locale}/about`} className="btn btn-outline">
              {t.hero.story}
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Vertical location mark */}
      <p
        aria-hidden="true"
        className="animate-fade-up absolute top-1/2 z-10 hidden -translate-y-1/2 text-[0.65rem] tracking-[0.5em] text-ivory/40 uppercase [writing-mode:vertical-rl] ltr:right-8 rtl:left-8 lg:block [:lang(ar)_&]:tracking-normal [:lang(ar)_&]:text-xs"
        style={{ animationDelay: "1.6s" }}
      >
        {t.brand.location}
      </p>

      {/* Scroll indicator */}
      <a
        href="#intro"
        className="animate-fade-up absolute bottom-8 z-10 hidden flex-col items-center gap-3 text-ivory/60 transition-colors hover:text-gold-light end-8 sm:flex lg:start-1/2 lg:end-auto lg:-translate-x-1/2 rtl:lg:translate-x-1/2"
        style={{ animationDelay: "2s" }}
      >
        <span className="text-[0.6rem] tracking-[0.4em] uppercase [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">{t.hero.scroll}</span>
        <span className="relative block h-14 w-px overflow-hidden bg-ivory/15" aria-hidden="true">
          <span className="absolute inset-x-0 top-0 block h-3 animate-scroll-dot bg-gold" />
        </span>
      </a>
    </section>
  );
}
