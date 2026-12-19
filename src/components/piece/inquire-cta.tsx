"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Magnetic } from "@/components/motion/magnetic";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  note: string;
};

export function InquireCta({ href, note }: Props) {
  const { t } = useI18n();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const node = anchorRef.current;
    if (!node) return;

    // The bar stands in for the button while it is off screen, and steps aside at the footer so
    // it never covers the last lines of the page.
    const footer = document.querySelector("footer");
    let anchorVisible = false;
    let footerVisible = false;
    const update = () => setShowBar(!anchorVisible && !footerVisible);

    const observer = new IntersectionObserver(
      ([entry]) => {
        anchorVisible = entry.isIntersecting;
        update();
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 },
    );
    observer.observe(node);

    const footerObserver = new IntersectionObserver(([entry]) => {
      footerVisible = entry.isIntersecting;
      update();
    });
    if (footer) footerObserver.observe(footer);

    return () => {
      observer.disconnect();
      footerObserver.disconnect();
    };
  }, []);

  return (
    <>
      {/* Rises with the piece page's first screen (piece.css: .pf [data-pf-cta]); the sticky bar below stays
          out of it, as a fixed element inside a transformed one would lose its place. */}
      <div ref={anchorRef} className="mt-10" data-pf="rise" data-pf-cta="" data-reveal="">
        {/* The molten pill: leans toward the pointer, a band of light crosses it now and then. */}
        <Magnetic strength={0.28} className="piece-cta-magnet flex w-full sm:inline-flex sm:w-auto">
          <a href={href} target="_blank" rel="noopener noreferrer" className="piece-cta w-full sm:w-auto">
            <WhatsAppIcon size={18} />
            {t.piece.inquire}
          </a>
        </Magnetic>
        <p className="mt-4 text-xs text-mist [:lang(ar)_&]:text-[0.8125rem]">{note}</p>
      </div>

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-[45] border-t border-line/80 bg-ink/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur-md transition-transform duration-300 lg:hidden",
          showBar ? "translate-y-0" : "translate-y-full pointer-events-none",
        )}
        aria-hidden={!showBar}
      >
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="piece-cta w-full min-h-12"
          tabIndex={showBar ? 0 : -1}
        >
          <WhatsAppIcon size={18} />
          {t.piece.inquire}
        </a>
      </div>
    </>
  );
}
