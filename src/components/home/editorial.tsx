"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { GemMark } from "@/components/brand/logo";
import { Emphasis } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";

/** Full-bleed cinematic section with a slow parallax photograph. */
export function Editorial({
  eyebrow,
  title,
  text,
  image,
  imageAlt,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image: StoredImage | null;
  imageAlt: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.18, 1.08, 1.18]);

  return (
    <section ref={ref} aria-labelledby="editorial-title" className="grain relative isolate flex min-h-[90svh] items-center overflow-hidden">
      <motion.div style={{ y, scale }} className="absolute -inset-y-[12%] inset-x-0 -z-10">
        {image ? (
          <Image src={image.url} alt={imageAlt} fill sizes="100vw" quality={80} className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#2a2317,#0b0b0b_70%)]" />
        )}
      </motion.div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink/55" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(11,11,11,0.15),rgba(11,11,11,0.85)_75%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-ink to-transparent" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink to-transparent" />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 1.4 }}
        className="shell relative py-32 text-center"
      >
        <GemMark className="mx-auto size-10 text-gold" strokeWidth={0.9} />
        <p className="eyebrow mt-8">{eyebrow}</p>
        <h2 id="editorial-title" className="display mx-auto mt-8 max-w-5xl text-5xl text-ivory sm:text-7xl lg:text-[7.5rem] [:lang(ar)_&]:lg:text-8xl">
          <Emphasis text={title} />
        </h2>
        <div className="mx-auto mt-10 h-px w-24 bg-gold/60" aria-hidden="true" />
        <p className="mx-auto mt-10 max-w-2xl font-display text-xl leading-relaxed text-ivory/85 italic sm:text-2xl [:lang(ar)_&]:font-sans [:lang(ar)_&]:text-xl [:lang(ar)_&]:not-italic [:lang(ar)_&]:leading-loose">
          {text}
        </p>
      </motion.div>
    </section>
  );
}
