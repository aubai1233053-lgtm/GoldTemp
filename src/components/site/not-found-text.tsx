"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { ArchFrame } from "@/components/motion/arch";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { Magnetic } from "@/components/motion/magnetic";
import { useI18n } from "@/components/providers";
import { useLoaderGate } from "@/components/site/loader-gate";
import { cn } from "@/lib/utils";

/**
 * A tall arch that draws itself on arrival — a gold line rising from both corners to the apex, a hot
 * tip leading it — then fills with a molten glow. With a fine pointer the glow follows it like a lamp
 * held up to the niche. Shared by the 404 and error pages. `children` sits inside the arch.
 */
export function Doorway({ children, className, tone = "molten" }: { children?: ReactNode; className?: string; tone?: "molten" | "calm" }) {
  const lampRef = useRef<HTMLSpanElement>(null);
  const fine = useFinePointer();
  // A first visit may land here: the doorway draws itself once the intro loader opens, not behind it.
  const ready = useLoaderGate();

  useEffect(() => {
    const lamp = lampRef.current;
    const frame = lamp?.closest(".doorway");
    if (!fine || !lamp || !frame) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      lamp.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = frame.getBoundingClientRect();
      // Pointer offset from the arch centre, damped and clamped so the lamp stays inside.
      tx = Math.max(-0.42, Math.min(0.42, (e.clientX - (r.left + r.width / 2)) / r.width)) * r.width * 0.6;
      ty = Math.max(-0.4, Math.min(0.4, (e.clientY - (r.top + r.height * 0.55)) / r.height)) * r.height * 0.6;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [fine]);

  return (
    <ArchFrame
      reveal="load"
      ready={ready}
      gap={18}
      delay={0.15}
      className={cn("doorway", className)}
      windowClassName="doorway-window"
      outlineClassName="doorway-outline"
      overlay={<div className="doorway-content">{children}</div>}
    >
      <span className={cn("doorway-glow", tone === "calm" && "doorway-glow--calm")} />
      <span ref={lampRef} className="doorway-lamp" />
    </ArchFrame>
  );
}

/** not-found.tsx receives no params, so the localized copy is read from the client i18n context. */
export function NotFoundText() {
  const { locale, t } = useI18n();
  return (
    <div className="flex flex-col items-center text-center">
      <Doorway className="nf-doorway">
        <p className="nf-code text-molten">404</p>
      </Doorway>
      <h1 className="display mt-12 text-4xl text-ivory sm:text-5xl [:lang(ar)_&]:text-[2.6rem] sm:[:lang(ar)_&]:text-5xl">{t.notFound.title}</h1>
      <p className="mx-auto mt-6 max-w-md leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">{t.notFound.text}</p>
      <Magnetic className="mt-11 inline-flex">
        <Link href={`/${locale}`} className="btn btn-outline min-h-14 px-8">
          {t.notFound.home}
        </Link>
      </Magnetic>
    </div>
  );
}
