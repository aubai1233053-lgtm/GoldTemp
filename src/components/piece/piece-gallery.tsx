"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { Expand } from "lucide-react";
import { Lightbox, type LightboxItem } from "@/components/gallery/lightbox";
import { useI18n } from "@/components/providers";
import { format } from "@/i18n/format";
import { cn } from "@/lib/utils";

/** Large primary photograph with thumbnails; opens the fullscreen viewer. */
export function PieceGallery({ items }: { items: LightboxItem[] }) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const current = items[active];
  if (!current) return null;

  const ratio = current.width / current.height;

  return (
    <div>
      <button
        type="button"
        onClick={() => setLightbox(active)}
        className="group frame relative block w-full cursor-zoom-in"
        aria-label={`${t.piece.viewFullscreen}: ${current.alt}`}
      >
        <div className="relative w-full" style={{ aspectRatio: ratio < 0.75 ? "3 / 4" : ratio > 1.6 ? "16 / 10" : `${current.width} / ${current.height}` }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <Image
                src={current.src}
                alt={current.alt}
                fill
                preload={active === 0}
                sizes="(min-width: 1024px) 58vw, 100vw"
                quality={90}
                className="object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <span className="absolute bottom-5 inline-flex items-center gap-2 bg-ink/70 px-4 py-2 text-[0.65rem] tracking-[0.22em] text-ivory/85 uppercase backdrop-blur transition-colors group-hover:text-gold-light end-5 [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">
          <Expand className="size-3.5" aria-hidden="true" />
          {t.piece.viewFullscreen}
        </span>
      </button>

      {current.caption && <p className="mt-4 text-sm text-mist">{current.caption}</p>}

      {items.length > 1 && (
        <ul className="mt-5 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {items.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                aria-label={format(t.piece.photo, { n: i + 1, total: items.length })}
                aria-current={i === active ? "true" : undefined}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden border transition-all duration-500",
                  i === active ? "border-gold" : "border-line opacity-60 hover:opacity-100",
                )}
              >
                <Image src={item.src} alt="" fill sizes="120px" quality={70} className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Lightbox items={items} index={lightbox} onIndexChange={setLightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
