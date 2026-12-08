"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { useI18n } from "@/components/providers";

export function WhatsAppFloat({ href }: { href: string }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.nav.whatsapp}
          initial={{ opacity: 0, scale: 0.8, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 16 }}
          transition={{ duration: 0.5 }}
          className="group fixed bottom-[max(env(safe-area-inset-bottom),1.25rem)] z-40 flex items-center gap-3 end-5 sm:end-8"
        >
          <span className="pointer-events-none hidden translate-x-2 bg-ink/90 px-4 py-2 text-xs text-ivory opacity-0 ring-1 ring-gold/25 backdrop-blur transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100 rtl:-translate-x-2 sm:block">
            {t.nav.whatsapp}
          </span>
          <span className="relative flex size-14 items-center justify-center rounded-full bg-ink text-gold ring-1 ring-gold/60 shadow-[0_10px_40px_-10px_rgba(198,161,91,0.45)] transition-colors duration-500 group-hover:bg-gold group-hover:text-ink">
            <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full ring-1 ring-gold/30 [animation-duration:3s]" />
            <WhatsAppIcon size={22} />
          </span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}
