"use client";

import { archPath, archSpring } from "@/components/motion/arch";

/** archPath() as an SVG objectBoundingBox clipPath on a photo, at flatten 0 / 0.5 / 1 (lab only). */
export function ArchPathDemo({ src }: { src: string }) {
  const steps = [0, 0.5, 1];
  return (
    <div className="grid grid-cols-3 gap-4 sm:gap-8">
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          {steps.map((f) => (
            <clipPath key={f} id={`lab-arch-${f * 10}`} clipPathUnits="objectBoundingBox">
              <path d={archPath(f)} />
            </clipPath>
          ))}
          <clipPath id="lab-arch-916" clipPathUnits="objectBoundingBox">
            <path d={archPath(0, archSpring(9, 16))} />
          </clipPath>
        </defs>
      </svg>
      {steps.map((f) => (
        <figure key={f}>
          <div
            className="relative aspect-[3/4] bg-cover bg-center"
            style={{ backgroundImage: `url(${src})`, clipPath: `url(#lab-arch-${f * 10})` }}
          />
          <figcaption className="mt-2 text-xs text-mist">archPath({f})</figcaption>
          <code className="mt-1 block break-all text-[10px] leading-snug text-mist/70" dir="ltr">
            {archPath(f)}
          </code>
        </figure>
      ))}
    </div>
  );
}

/** archPath(0, archSpring(9, 16)) next to the CSS mask on a 9:16 frame — they should match. */
export function ArchPathTall({ src }: { src: string }) {
  return (
    <div
      className="relative aspect-[9/16] bg-cover bg-center"
      style={{ backgroundImage: `url(${src})`, clipPath: "url(#lab-arch-916)" }}
    />
  );
}
