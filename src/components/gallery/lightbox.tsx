"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { useI18n } from "@/components/providers";
import { format } from "@/i18n/format";
import { cn } from "@/lib/utils";

export type LightboxItem = {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  title?: string;
  subtitle?: string;
  /** Link to the piece page (omitted when already on it). */
  href?: string;
};

type LightboxProps = {
  items: LightboxItem[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

const ZOOM = 2.4;
const noopSubscribe = () => () => {};

export function Lightbox({ items, index, onIndexChange, onClose }: LightboxProps) {
  const { t, dir } = useI18n();
  const open = index !== null && items.length > 0;
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <LightboxDialog
          key="lightbox"
          items={items}
          index={index}
          onIndexChange={onIndexChange}
          onClose={onClose}
          t={t}
          dir={dir}
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}

function LightboxDialog({
  items,
  index,
  onIndexChange,
  onClose,
  t,
  dir,
}: {
  items: LightboxItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  t: ReturnType<typeof useI18n>["t"];
  dir: "rtl" | "ltr";
}) {
  const item = items[index];
  const count = items.length;
  const [direction, setDirection] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const pointerDown = useRef(false);
  const dragged = useRef(false);
  const lastTap = useRef(0);

  const go = useCallback(
    (step: 1 | -1) => {
      if (count < 2) return;
      setDirection(step);
      setZoomed(false);
      onIndexChange((index + step + count) % count);
    },
    [count, index, onIndexChange],
  );

  // Keyboard controls, focus trap, scroll lock and focus restore
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      if (e.key === "Escape") {
        e.preventDefault();
        if (zoomed) setZoomed(false);
        else onClose();
      } else if (e.key === forward) {
        e.preventDefault();
        go(1);
      } else if (e.key === backward) {
        e.preventDefault();
        go(-1);
      } else if (e.key === "+" || e.key === "=") {
        setZoomed(true);
      } else if (e.key === "-") {
        setZoomed(false);
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]"),
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dir, go, onClose, zoomed]);

  // Keep the active thumbnail in view
  useEffect(() => {
    const active = thumbsRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    active?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [index]);

  const updateOrigin = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setOrigin({
      x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)),
    });
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (zoomed) return;
    const threshold = 70;
    const swipe = info.offset.x;
    if (Math.abs(swipe) < threshold && Math.abs(info.velocity.x) < 400) return;
    // In RTL the next image comes from the left, so a rightward swipe advances.
    const forward = dir === "rtl" ? swipe > 0 : swipe < 0;
    go(forward ? 1 : -1);
  };

  const slide = dir === "rtl" ? -1 : 1;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.lightbox.label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="fixed inset-0 z-[100] flex flex-col bg-ink/[0.97] text-ivory backdrop-blur-sm"
    >
      {/* Top bar */}
      <div className="relative z-20 flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <p className="font-display text-lg tabular-nums text-ivory/80" aria-live="polite">
          {format(t.lightbox.counter, { n: String(index + 1).padStart(2, "0"), total: String(count).padStart(2, "0") })}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? t.lightbox.zoomOut : t.lightbox.zoomIn}
            aria-pressed={zoomed}
            className="inline-flex size-11 items-center justify-center rounded-full border border-ivory/15 text-ivory/80 transition-colors hover:border-gold hover:text-gold-light"
          >
            {zoomed ? <ZoomOut className="size-5" aria-hidden="true" /> : <ZoomIn className="size-5" aria-hidden="true" />}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.lightbox.close}
            className="inline-flex size-11 items-center justify-center rounded-full border border-ivory/15 text-ivory/80 transition-colors hover:border-gold hover:text-gold-light"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="relative min-h-0 flex-1">
        <AnimatePresence initial={false} custom={direction * slide} mode="popLayout">
          <motion.div
            key={item.id}
            custom={direction * slide}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 80 }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: d * -80 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            drag={zoomed || count < 2 ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragStart={() => (dragged.current = true)}
            onDragEnd={onDragEnd}
            className="absolute inset-0 flex touch-pan-y items-center justify-center px-4 sm:px-20 lg:px-28"
          >
            <div
              className={cn("relative size-full overflow-hidden", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
              onPointerDown={(e) => {
                pointerDown.current = true;
                if (zoomed && e.pointerType !== "mouse") updateOrigin(e);
              }}
              onPointerMove={(e) => {
                if (zoomed && (e.pointerType === "mouse" || pointerDown.current)) updateOrigin(e);
              }}
              onPointerUp={(e) => {
                pointerDown.current = false;
                if (dragged.current) {
                  dragged.current = false;
                  return;
                }
                if (e.pointerType === "mouse") {
                  // Mouse: a click toggles zoom at the cursor
                  if (!zoomed) updateOrigin(e);
                  setZoomed((z) => !z);
                } else {
                  // Touch: double-tap toggles zoom at the tapped point
                  const now = Date.now();
                  if (now - lastTap.current < 320) {
                    if (!zoomed) updateOrigin(e);
                    setZoomed((z) => !z);
                    lastTap.current = 0;
                  } else {
                    lastTap.current = now;
                  }
                }
              }}
              style={{ touchAction: zoomed ? "none" : "pan-y" }}
            >
              <motion.div
                className="absolute inset-0"
                animate={{ scale: zoomed ? ZOOM : 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: `${origin.x}% ${origin.y}%` }}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes={zoomed ? "200vw" : "(min-width: 1024px) 85vw, 100vw"}
                  quality={90}
                  className="select-none object-contain"
                  draggable={false}
                  loading="eager"
                />
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t.lightbox.previous}
              className="absolute top-1/2 z-10 hidden size-14 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/15 bg-ink/50 text-ivory/80 backdrop-blur transition-colors start-6 hover:border-gold hover:text-gold-light sm:inline-flex"
            >
              <ChevronLeft className="size-6 rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t.lightbox.next}
              className="absolute top-1/2 z-10 hidden size-14 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/15 bg-ink/50 text-ivory/80 backdrop-blur transition-colors end-6 hover:border-gold hover:text-gold-light sm:inline-flex"
            >
              <ChevronRight className="size-6 rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Caption + thumbnails */}
      <div className="relative z-20 border-t border-ivory/10 bg-ink/80">
        <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="min-w-0">
            {item.subtitle && <p className="eyebrow text-[0.62rem] [:lang(ar)_&]:text-xs">{item.subtitle}</p>}
            {item.title && <p className="mt-1 truncate font-display text-xl text-ivory sm:text-2xl">{item.title}</p>}
            {item.caption && <p className="mt-1 line-clamp-2 text-sm text-mist">{item.caption}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-6">
            {count > 1 && (
              <div className="flex items-center gap-2 sm:hidden">
                <button type="button" onClick={() => go(-1)} aria-label={t.lightbox.previous} className="inline-flex size-11 items-center justify-center rounded-full border border-ivory/15">
                  <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t.lightbox.next} className="inline-flex size-11 items-center justify-center rounded-full border border-ivory/15">
                  <ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden="true" />
                </button>
              </div>
            )}
            {item.href && (
              <Link href={item.href} onClick={onClose} className="link-line text-[0.7rem] tracking-[0.24em] text-gold-light uppercase [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal">
                {t.lightbox.viewPiece}
                <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            )}
            <p className="hidden text-xs text-mist/70 lg:block">{t.lightbox.hint}</p>
          </div>
        </div>
        {count > 1 && (
          <div
            ref={thumbsRef}
            role="group"
            aria-label={t.lightbox.thumbnails}
            className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:px-8"
          >
            {items.map((thumb, i) => (
              <button
                key={thumb.id}
                type="button"
                data-index={i}
                onClick={() => {
                  setDirection(i > index ? 1 : -1);
                  setZoomed(false);
                  onIndexChange(i);
                }}
                aria-label={format(t.piece.photo, { n: i + 1, total: count })}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "relative h-16 w-14 shrink-0 overflow-hidden border transition-all duration-500 sm:h-20 sm:w-16",
                  i === index ? "border-gold opacity-100" : "border-transparent opacity-45 hover:opacity-90",
                )}
              >
                <Image src={thumb.src} alt="" fill sizes="64px" quality={70} className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
