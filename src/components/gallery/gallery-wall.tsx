"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Lightbox, type LightboxItem } from "./lightbox";

/** Exhibition wall of every photograph; any image opens the fullscreen viewer. */
export function GalleryWall({ items }: { items: LightboxItem[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState<number | null>(null);

  return (
    <>
      <ul className="columns-2 gap-3 sm:gap-5 md:columns-3 xl:columns-4 [&>li]:mb-3 sm:[&>li]:mb-5 [&>li]:break-inside-avoid">
        {items.map((item, i) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -8% 0px" }}
            transition={{ duration: 1, delay: (i % 4) * 0.08 }}
          >
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group frame block w-full cursor-zoom-in text-start"
              aria-label={`${t.piece.viewFullscreen}: ${item.title ?? item.alt}`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                sizes="(min-width: 1280px) 24vw, (min-width: 768px) 32vw, 48vw"
                quality={75}
                className="h-auto w-full transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/85 via-ink/10 to-transparent p-4 opacity-0 transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {item.subtitle && <span className="eyebrow text-[0.58rem] [:lang(ar)_&]:text-[0.7rem]">{item.subtitle}</span>}
                {item.title && <span className="mt-1 font-display text-lg leading-tight text-ivory">{item.title}</span>}
                <Maximize2 className="absolute top-4 size-4 text-gold-light end-4" />
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
      <Lightbox items={items} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)} />
    </>
  );
}
