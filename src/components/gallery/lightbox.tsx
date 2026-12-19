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
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import { ArrowLeft, ArrowRight, X, ZoomIn, ZoomOut } from "lucide-react";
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
  /** Photos whose full file has arrived (their soft preview can fade away). */
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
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

  // Smooth scrolling ignores body overflow: hold it while the viewer is open (the page behind would
  // otherwise glide away under the wheel). data-lenis-prevent on the dialog keeps its own strip native.
  const lenis = useLenis();
  useEffect(() => {
    lenis?.stop();
    return () => lenis?.start();
  }, [lenis]);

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
      data-lenis-prevent=""
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      // Always dark (plum), whatever the theme: .lb re-declares the dark theme tokens for its subtree.
      className="lb fixed inset-0 isolate z-[100] flex flex-col"
    >
      {/* Plum backdrop with a faint molten glow pooled behind the photograph */}
      <div aria-hidden="true" className="lb-backdrop" />

      {/* Top bar */}
      <div className="relative z-20 flex items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-5">
        <p className="font-display text-xl tabular-nums text-ivory/85 [:lang(ar)_&]:font-sans [:lang(ar)_&]:text-lg" aria-live="polite">
          {format(t.lightbox.counter, { n: String(index + 1), total: String(count) })}
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? t.lightbox.zoomOut : t.lightbox.zoomIn}
            aria-pressed={zoomed}
            className="lb-btn"
          >
            {zoomed ? <ZoomOut className="size-[1.15rem]" strokeWidth={1.4} aria-hidden="true" /> : <ZoomIn className="size-[1.15rem]" strokeWidth={1.4} aria-hidden="true" />}
          </button>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t.lightbox.close} className="lb-btn">
            <X className="size-[1.15rem]" strokeWidth={1.4} aria-hidden="true" />
          </button>
        </div>
        {count > 1 && (
          <span aria-hidden="true" className="lb-progress">
            <span style={{ transform: `scaleX(${(index + 1) / count})` }} />
          </span>
        )}
      </div>

      {/* Stage */}
      <motion.div
        className="relative min-h-0 flex-1"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <AnimatePresence initial={false} custom={direction * slide} mode="popLayout">
          <motion.div
            key={item.id}
            custom={direction * slide}
            variants={{
              // Slide and crossfade: the next photo drifts in from its side and settles from a slight
              // scale while the previous one recedes the other way.
              enter: (d: number) => ({ opacity: 0, x: d * 64, scale: 0.965 }),
              center: { opacity: 1, x: 0, scale: 1 },
              exit: (d: number) => ({
                opacity: 0,
                x: d * -48,
                scale: 0.985,
                transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1] },
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            drag={zoomed || count < 2 ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragStart={() => (dragged.current = true)}
            onDragEnd={onDragEnd}
            className="absolute inset-0 flex touch-pan-y items-center justify-center px-4 sm:px-20 lg:px-28"
          >
            <div
              className={cn("lb-stage relative size-full overflow-hidden", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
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
                {/* A box the photo's own shape (piece.css: .lb-photo), so the soft preview stays inside it. */}
                <div className="lb-photo" style={{ "--lb-r": item.width && item.height ? item.width / item.height : 1 } as CSSProperties}>
                  {/* Soft preview from the thumbnail file (usually cached already) while the full photo loads. */}
                  <Image
                    src={item.src}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="64px"
                    quality={70}
                    className={cn(
                      "pointer-events-none scale-110 select-none object-contain blur-xl transition-opacity duration-700",
                      loaded.has(item.id) ? "opacity-0" : "opacity-70",
                    )}
                    draggable={false}
                  />
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes={zoomed ? "200vw" : "(min-width: 1024px) 85vw, 100vw"}
                    quality={90}
                    className="select-none object-contain"
                    draggable={false}
                    loading="eager"
                    onLoad={() => setLoaded((set) => (set.has(item.id) ? set : new Set(set).add(item.id)))}
                  />
                </div>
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
              data-dir="prev"
              className="lb-btn lb-nav absolute top-1/2 z-10 -mt-[1.875rem] hidden start-6 sm:inline-flex"
            >
              <ArrowLeft className="size-5 rtl:-scale-x-100" strokeWidth={1.3} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t.lightbox.next}
              data-dir="next"
              className="lb-btn lb-nav absolute top-1/2 z-10 -mt-[1.875rem] hidden end-6 sm:inline-flex"
            >
              <ArrowRight className="size-5 rtl:-scale-x-100" strokeWidth={1.3} aria-hidden="true" />
            </button>
          </>
        )}
      </motion.div>

      {/* Caption + thumbnails */}
      <div className="lb-panel relative z-20">
        <div className="flex flex-col gap-3 px-4 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="min-w-0">
            {item.subtitle && <p className="eyebrow text-[0.8rem] [:lang(ar)_&]:text-sm">{item.subtitle}</p>}
            {item.title && <p className="mt-1 truncate font-display text-2xl text-ivory sm:text-3xl [:lang(ar)_&]:leading-normal">{item.title}</p>}
            {item.caption && <p className="mt-1 line-clamp-2 text-sm text-mist">{item.caption}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-5">
            {count > 1 && (
              <div className="flex items-center gap-2 sm:hidden">
                <button type="button" onClick={() => go(-1)} aria-label={t.lightbox.previous} className="lb-btn">
                  <ArrowLeft className="size-5 rtl:-scale-x-100" strokeWidth={1.3} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t.lightbox.next} className="lb-btn">
                  <ArrowRight className="size-5 rtl:-scale-x-100" strokeWidth={1.3} aria-hidden="true" />
                </button>
              </div>
            )}
            {item.href && (
              <Link href={item.href} onClick={onClose} className="btn btn-outline min-h-11 px-5 text-sm">
                {t.lightbox.viewPiece}
              </Link>
            )}
            <p className="hidden text-xs text-ivory/45 lg:block">{t.lightbox.hint}</p>
          </div>
        </div>
        {count > 1 && (
          <motion.div
            ref={thumbsRef}
            layoutScroll
            role="group"
            aria-label={t.lightbox.thumbnails}
            className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pt-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:px-8"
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
                className="lb-thumb"
              >
                <span className="absolute inset-0 overflow-hidden bg-ink-2">
                  <Image src={thumb.src} alt="" fill sizes="64px" quality={70} className="object-cover" />
                </span>
                {i === index && (
                  <motion.span layoutId="lb-thumb-indicator" className="lb-thumb-indicator" transition={{ type: "spring", stiffness: 340, damping: 34 }} />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
