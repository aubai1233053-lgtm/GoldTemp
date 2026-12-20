"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";
import { stripEmphasis } from "@/lib/utils";

/** Where the headline breaks: its first third (at least one word) on the first line, the rest below. */
function splitTitle(title: string): [string, string] {
  const words = stripEmphasis(title).trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return [words.join(" "), ""];
  const head = Math.max(1, Math.ceil(words.length / 3));
  return [words.slice(0, head).join(" "), words.slice(head).join(" ")];
}

/**
 * The reading room between the pieces and the store: always dark, and the words are the moment.
 * The photograph holds still behind the band (a sticky stage, so it stays while the words pass over
 * it) under a deep plum veil, settling slowly as the band goes by. The headline is set huge in metal,
 * its first word at the reading start and the rest at the far edge, and a band of light crosses it as
 * it rises (scroll-linked, from the shared .text-molten rules). Then the paragraph, set as display
 * type, gilds word by word as it is read, and as it does the veil thins: the room lights up with the
 * reading, until the gold behind the words is seen.
 * Cost: one transform (the photo) and one opacity (the veil), both on single composited layers, and
 * ScrollFill's one custom property; no second photo, no masks, no loops.
 * Reduced motion: still photo at its reading depth, text fully lit, metal at rest. No JavaScript: the
 * photo, the veil and every word are there.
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
  const readRef = useRef<HTMLDivElement>(null);
  // 0 when the band's top meets the bottom of the screen, 1 when its end does (the stage lets go).
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.16, 1]);
  // The reading: the same range as the paragraph's own fill, so the room brightens with the words.
  const { scrollYProgress: reading } = useScroll({ target: readRef, offset: ["start 0.85", "end 0.4"] });
  const veil = useTransform(reading, [0, 1], [0.8, 0.46]);

  const [head, rest] = splitTitle(title);

  return (
    <section
      ref={ref}
      aria-labelledby="editorial-title"
      className="editorial relative isolate overflow-clip bg-night text-pearl"
    >
      {/* The stage: pinned for the length of the band; the copy scrolls over it. */}
      <div className="editorial-stage sticky top-0 -mb-[100svh] h-[100svh] overflow-hidden">
        <motion.div
          aria-hidden={image ? undefined : true}
          className="editorial-settle absolute inset-0 origin-center"
          style={{ scale }}
        >
          {image ? (
            <Image src={image.url} alt={imageAlt} fill sizes="100vw" quality={80} className="object-cover" />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#2a1c26,#170d14_70%)]" />
          )}
        </motion.div>
        <motion.div aria-hidden="true" className="editorial-veil absolute inset-0 bg-plum" style={{ opacity: veil }} />
        <div aria-hidden="true" className="editorial-scrim absolute inset-0" />
      </div>

      <div className="editorial-copy shell relative">
        <header className="editorial-head">
          <Eyebrow index={chapter}>{eyebrow}</Eyebrow>
          <h2 id="editorial-title" className="editorial-title display text-molten">
            <span className="editorial-title-line">{head}</span>
            {rest && (
              <>
                {" "}
                <span className="editorial-title-line editorial-title-end">{rest}</span>
              </>
            )}
          </h2>
        </header>
        <div ref={readRef} className="editorial-read">
          <ScrollFill text={text} from={0.3} offset={["start 0.85", "end 0.4"]} className="editorial-words" />
        </div>
      </div>
    </section>
  );
}
