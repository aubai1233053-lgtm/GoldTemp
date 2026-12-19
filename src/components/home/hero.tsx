"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { Emphasis } from "@/components/ui/typography";
import { useI18n } from "@/components/providers";
import type { StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

type HeroProps = {
  title: string;
  description: string;
  image: StoredImage | null;
  imageAlt: string;
  /** Primary call to action: the collections page. */
  exploreHref: string;
  /** Secondary call to action: WhatsApp chat with the store (pre-filled message). */
  whatsappHref: string;
};

/** Fixed brand plum — never theme `ink` (light mode would turn this cream). */
const PLUM = "#170D14";
const PEARL = "#F7F3EB";

export function Hero({ title, description, image, imageAlt, exploreHref: _exploreHref, whatsappHref: _whatsappHref }: HeroProps) {
  const { locale } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const veil = useTransform(scrollYProgress, [0, 0.85], [0, 0.55]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const isAr = locale === "ar";

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden"
      style={{ backgroundColor: PLUM }}
      data-hero
    >
      <motion.div
        style={reduce ? undefined : { y: imageY, scale: imageScale }}
        className="absolute inset-x-0 top-0 -z-10 h-[62svh] sm:inset-0 sm:h-auto"
      >
        {image ? (
          <div className="absolute inset-0 sm:rtl:-scale-x-100">
            <Image
              src={image.url}
              alt={imageAlt}
              fill
              preload
              sizes="100vw"
              quality={80}
              className="object-cover object-[72%_center] sm:object-[70%_center]"
            />
          </div>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,#2a1c26,#170d14_65%)]" />
        )}
      </motion.div>

      {!reduce && (
        <motion.div aria-hidden="true" style={{ opacity: veil, backgroundColor: PLUM }} className="absolute inset-0 -z-10" />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 hidden sm:block"
        style={{
          backgroundImage: isAr
            ? `linear-gradient(to left, ${PLUM} 0%, rgba(23,13,20,0.94) 36%, rgba(23,13,20,0.4) 56%, transparent 76%)`
            : `linear-gradient(to right, ${PLUM} 0%, rgba(23,13,20,0.94) 36%, rgba(23,13,20,0.4) 56%, transparent 76%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 hidden h-56 sm:block"
        style={{
          backgroundImage: `linear-gradient(to top, ${PLUM}, rgba(23,13,20,0.55), transparent)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[62svh] -z-10 h-[38svh] sm:hidden"
        style={{ backgroundColor: PLUM }}
      />

      <motion.div
        style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
        className="shell relative z-10 mt-auto flex flex-1 flex-col justify-end pb-20 pt-[66svh] sm:pb-28 sm:pt-40 lg:pb-36"
      >
        <div className="max-w-xl lg:max-w-[44%]">
          <h1
            id="hero-title"
            className={cn(
              "display animate-fade-up",
              isAr
                ? "text-[2.75rem] leading-[1.35] xs:text-5xl sm:text-6xl lg:text-[5.5rem]"
                : "text-[3.25rem] leading-[0.98] xs:text-6xl sm:text-7xl lg:text-[7.5rem]",
            )}
            style={{ animationDelay: "0.25s", color: PEARL }}
          >
            <Emphasis text={title} />
          </h1>

          <p
            className="animate-fade-up mt-8 max-w-md text-base leading-[1.75] sm:text-[1.0625rem] [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]"
            style={{ animationDelay: "0.45s", color: "rgba(247,243,235,0.72)" }}
          >
            {description}
          </p>
        </div>
      </motion.div>
    </section>
  );
}
