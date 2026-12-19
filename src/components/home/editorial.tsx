"use client";

import Image from "next/image";
import { motion, useInView, useScroll, useTransform, type MotionStyle } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";

/**
 * Gold dust, placed by hand (never random, so server and client agree). It lives inside the window
 * light, so a mote is only seen while the light is on it, as dust is. x / y in % of the band (x along
 * the reading direction), size in px, delay and duration in s.
 */
const MOTES: readonly [x: number, y: number, size: number, delay: number, duration: number][] = [
  [4, 22, 3, 0, 12],
  [8, 58, 5, 4.2, 14],
  [11, 84, 9, 7.1, 15],
  [15, 36, 2, 2.4, 11.5],
  [19, 70, 4, 9.3, 13],
  [22, 14, 6, 5.6, 16],
  [26, 48, 3, 1.1, 12.5],
  [30, 88, 5, 6.4, 14.5],
  [33, 28, 10, 3.3, 17],
  [37, 62, 2, 8.2, 11],
  [41, 42, 4, 0.7, 13.5],
  [45, 80, 3, 5.0, 12],
  [49, 18, 5, 10.4, 15.5],
  [53, 54, 2, 2.9, 11],
  [58, 74, 7, 7.7, 16],
  [62, 34, 3, 4.6, 12.5],
];

/**
 * The full-bleed pause between the pieces and the store: always dark. The photograph settles (zooms
 * out from 1.18) under a plum veil as the band rises into view. Then the signature moment: sunlight
 * falls through a pair of tall pointed arched windows onto the gold. Inside the two patches of light
 * the veil is lifted and the photo shines at full brightness, gold dust drifts only where the light
 * is, and the patches travel slowly along the reading direction as the page scrolls, like the sun
 * moving across a room. The title rises word by word and the text gilds as it is read, over a soft
 * shadow that keeps it legible on bright metal.
 * Reduced motion: still photo, the light at rest, text fully lit, no dust. No JavaScript: photo,
 * veil and text (the light is decoration and stays off).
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
  const awake = useInView(ref, { margin: "200px 0px" });
  // 0 when the band's top meets the bottom of the screen, 1 when its bottom leaves the top.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Settles while the band rises into place, then rests; a slow drift carries on to the end.
  const scale = useTransform(scrollYProgress, [0, 0.5], [1.18, 1]);
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  // The veil deepens a little as the band takes the screen, so the light and the words carry.
  const veil = useTransform(scrollYProgress, [0.1, 0.5], [0.42, 0.62]);
  // The window light: comes on as the band arrives, then travels along the reading direction
  // (--lx, in % of the band's width; CSS turns it into a transform and mirrors it in Arabic).
  const lightOn = useTransform(scrollYProgress, [0.06, 0.4], [0, 1]);
  const lightX = useTransform(scrollYProgress, [0, 1], [-26, 16]);

  // Always motion values (never swapped for static ones after hydration): reduced motion is handled
  // in CSS (home.css), which also covers the moment before hydration.
  const photoStyle: MotionStyle = { scale, y };
  const lightStyle = { "--lx": lightX, opacity: lightOn } as MotionStyle;

  return (
    <section
      ref={ref}
      aria-labelledby="editorial-title"
      className="editorial relative isolate flex min-h-[100svh] items-center overflow-hidden bg-night text-pearl"
      data-awake={awake ? "" : undefined}
    >
      <motion.div
        aria-hidden={image ? undefined : true}
        className="editorial-photo editorial-settle absolute inset-x-0 -inset-y-[6%] -z-10 origin-center"
        style={photoStyle}
      >
        {image ? (
          <Image src={image.url} alt={imageAlt} fill sizes="100vw" quality={80} className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#2a1c26,#170d14_70%)]" />
        )}
      </motion.div>

      {/* Veil: plum over the whole photograph. */}
      <motion.div aria-hidden="true" className="editorial-veil absolute inset-0 -z-10 bg-plum" style={{ opacity: veil }} />

      {/* Window light: the arched patches (a CSS mask that moves) over an unveiled copy of the photo
          that counter-moves, so the gold stays put and only the light travels. Same image URL, so
          the browser fetches and decodes it once. */}
      <motion.div aria-hidden="true" className="editorial-light absolute inset-0 -z-10" style={lightStyle}>
        <div className="editorial-room absolute inset-0">
          {image && (
            <motion.div className="editorial-settle absolute inset-x-0 -inset-y-[6%] origin-center" style={photoStyle}>
              <Image src={image.url} alt="" fill sizes="100vw" quality={80} className="editorial-lit object-cover" />
            </motion.div>
          )}
          <div className="editorial-glow absolute inset-0" />
          <div className="editorial-dust absolute inset-0">
            {MOTES.map(([x, yy, size, delay, duration], i) => (
              <span
                key={i}
                className="editorial-mote"
                style={{ "--x": `${x}%`, "--y": `${yy}%`, "--s": `${size}px`, "--d": `${delay}s`, "--t": `${duration}s` } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Edges deepen; the middle keeps a soft shade where the words sit. */}
      <div aria-hidden="true" className="editorial-scrim absolute inset-0 -z-10" />

      <div className="editorial-copy shell relative py-28 text-center sm:py-36">
        <Eyebrow index={chapter} className="justify-center">
          {eyebrow}
        </Eyebrow>
        <SplitReveal
          as="h2"
          id="editorial-title"
          text={title}
          amount={0.4}
          className="display mx-auto mt-7 max-w-5xl text-[2.9rem] text-pearl sm:text-7xl lg:text-[6.5rem] [:lang(ar)_&]:text-[3.5rem] sm:[:lang(ar)_&]:text-7xl lg:[:lang(ar)_&]:text-[6.75rem]"
        />
        <div aria-hidden="true" className="editorial-rule mx-auto mt-10" />
        <ScrollFill
          text={text}
          from={0.34}
          offset={["start 0.92", "end 0.6"]}
          className="mx-auto mt-9 max-w-2xl text-lg leading-[1.75] text-pearl sm:text-[1.375rem] sm:leading-[1.7] [:lang(ar)_&]:text-xl [:lang(ar)_&]:leading-[1.95] sm:[:lang(ar)_&]:text-[1.5rem]"
        />
      </div>
    </section>
  );
}
