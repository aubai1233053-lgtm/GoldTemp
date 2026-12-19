"use client";

import Image from "next/image";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";

/**
 * Gold dust: motes of light drifting up through the veil, placed by hand (never random, so server
 * and client agree). x / y in % of the band, size in px, delay and duration in s.
 */
const MOTES: readonly [x: number, y: number, size: number, delay: number, duration: number][] = [
  [6, 74, 9, 0, 13],
  [12, 30, 5, 3.4, 15],
  [19, 86, 12, 6.2, 14],
  [27, 52, 6, 1.6, 16],
  [34, 16, 8, 8.1, 14.5],
  [42, 90, 5, 4.4, 15.5],
  [58, 82, 10, 2.2, 13.5],
  [65, 20, 5, 7.3, 16.5],
  [72, 64, 13, 0.9, 14],
  [79, 38, 6, 5.1, 15],
  [87, 80, 9, 9.2, 13],
  [94, 28, 5, 2.9, 16],
];

/**
 * The full-bleed pause between the pieces and the store: always dark. The photograph settles (zooms
 * out from 1.18) as the band rises into view, under a plum veil and a scrim that keeps the type
 * legible; a few motes of gold dust drift through the light; the title rises word by word and the
 * text gilds as it is read. Reduced motion: still photo at rest, text fully lit, no dust.
 */
export function Editorial({
  eyebrow,
  title,
  text,
  image,
  imageAlt,
  chapter = 4,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image: StoredImage | null;
  imageAlt: string;
  chapter?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const awake = useInView(ref, { margin: "200px 0px" });
  // 0 when the band's top meets the bottom of the screen, 1 when its bottom leaves the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Settles while the band rises into place, then rests; a slow drift carries on to the end.
  const scale = useTransform(scrollYProgress, [0, 0.5], [1.18, 1]);
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  // The veil deepens a little as the band takes the screen, so the gilded words carry.
  const veil = useTransform(scrollYProgress, [0.1, 0.5], [0.42, 0.6]);

  return (
    <section
      ref={ref}
      aria-labelledby="editorial-title"
      className="editorial relative isolate flex min-h-[100svh] items-center overflow-hidden bg-night text-pearl"
      data-awake={awake ? "" : undefined}
    >
      <motion.div
        aria-hidden={image ? undefined : true}
        className="editorial-photo absolute inset-x-0 -inset-y-[6%] -z-10 origin-center"
        style={{ scale: reduce ? 1 : scale, y: reduce ? "0%" : y }}
      >
        {image ? (
          <Image src={image.url} alt={imageAlt} fill sizes="100vw" quality={80} className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#2a1c26,#170d14_70%)]" />
        )}
      </motion.div>

      {/* Veil: plum over everything, deeper at the edges, a soft scrim where the words sit. */}
      <motion.div aria-hidden="true" className="absolute inset-0 -z-10 bg-plum" style={{ opacity: reduce ? 0.55 : veil }} />
      <div aria-hidden="true" className="editorial-scrim absolute inset-0 -z-10" />

      <div aria-hidden="true" className="editorial-dust absolute inset-0 -z-10">
        {MOTES.map(([x, yy, size, delay, duration], i) => (
          <span
            key={i}
            className="editorial-mote"
            style={{ "--x": `${x}%`, "--y": `${yy}%`, "--s": `${size}px`, "--d": `${delay}s`, "--t": `${duration}s` } as CSSProperties}
          />
        ))}
      </div>

      <div className="shell relative py-28 text-center sm:py-36">
        <Eyebrow index={chapter} className="justify-center">
          {eyebrow}
        </Eyebrow>
        <SplitReveal
          as="h2"
          id="editorial-title"
          text={title}
          amount={0.4}
          className="display mx-auto mt-7 max-w-5xl text-[2.9rem] text-pearl sm:text-7xl lg:text-[6.5rem] [:lang(ar)_&]:text-[3.25rem] sm:[:lang(ar)_&]:text-7xl lg:[:lang(ar)_&]:text-[6.75rem]"
        />
        <div aria-hidden="true" className="editorial-rule mx-auto mt-10" />
        <ScrollFill
          text={text}
          from={0.2}
          className="mx-auto mt-9 max-w-2xl text-lg leading-[1.75] text-pearl sm:text-[1.375rem] sm:leading-[1.7] [:lang(ar)_&]:text-xl [:lang(ar)_&]:leading-[1.95] sm:[:lang(ar)_&]:text-[1.5rem]"
        />
      </div>
    </section>
  );
}
