"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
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
      <div ref={anchorRef} className="mt-10">
        <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-gold w-full sm:w-auto min-h-11">
          <WhatsAppIcon size={16} />
          {t.piece.inquire}
        </a>
        <p className="mt-3 text-xs text-mist">{note}</p>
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
          className="btn btn-gold w-full min-h-11"
          tabIndex={showBar ? 0 : -1}
        >
          <WhatsAppIcon size={16} />
          {t.piece.inquire}
        </a>
      </div>
    </>
  );
}
