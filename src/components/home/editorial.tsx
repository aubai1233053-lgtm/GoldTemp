"use client";

import Image from "next/image";
import { Emphasis, Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";

/** Full-bleed editorial pause — image and copy visible immediately. */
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
  return (
    <section aria-labelledby="editorial-title" className="relative isolate flex min-h-[85svh] items-center overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {image ? (
          <Image src={image.url} alt={imageAlt} fill sizes="100vw" quality={80} className="object-cover" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#2a1c26,#170d14_70%)]" />
        )}
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#170D14]/65" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent,rgba(23,13,20,0.75)_80%)]" />

      <div className="shell relative py-24 text-center sm:py-28">
        <Eyebrow index={chapter} className="justify-center">
          {eyebrow}
        </Eyebrow>
        <h2
          id="editorial-title"
          className="display mx-auto mt-6 max-w-4xl text-4xl text-[#F7F3EB] sm:text-6xl lg:text-[5.25rem] [:lang(ar)_&]:lg:text-7xl"
        >
          <Emphasis text={title} />
        </h2>
        <div className="mx-auto mt-8 h-px w-14 bg-gold/50" aria-hidden="true" />
        <p className="mx-auto mt-6 max-w-xl text-base leading-[1.75] text-[#F7F3EB]/75 sm:text-lg [:lang(ar)_&]:text-xl [:lang(ar)_&]:leading-[1.9]">
          {text}
        </p>
      </div>
    </section>
  );
}
