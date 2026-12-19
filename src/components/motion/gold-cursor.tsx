"use client";

import { motion, useMotionValue, useMotionValueEvent, useSpring, useTransform, useVelocity } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/providers";

/* -------------------------------------------------------------------------------------------------
 * Pointer capability — shared by every pointer effect (cursor, Magnetic, Loupe, Sheen).
 * ---------------------------------------------------------------------------------------------- */

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

let mediaQueries: [MediaQueryList, MediaQueryList] | null = null;
function pointerQueries(): [MediaQueryList, MediaQueryList] {
  mediaQueries ??= [window.matchMedia(FINE_POINTER_QUERY), window.matchMedia(REDUCED_MOTION_QUERY)];
  return mediaQueries;
}

function subscribeFinePointer(onChange: () => void): () => void {
  const queries = pointerQueries();
  for (const query of queries) query.addEventListener("change", onChange);
  return () => {
    for (const query of queries) query.removeEventListener("change", onChange);
  };
}

function finePointerSnapshot(): boolean {
  const [fine, reduce] = pointerQueries();
  return fine.matches && !reduce.matches;
}

/**
 * True when the primary pointer hovers and is precise (mouse, trackpad) and the visitor has not asked
 * for reduced motion. Updates live when either changes. Always false on the server and during
 * hydration, so pointer effects attach only after the first client render.
 */
export function useFinePointer(): boolean {
  return useSyncExternalStore(subscribeFinePointer, finePointerSnapshot, () => false);
}

/* -------------------------------------------------------------------------------------------------
 * Gold cursor
 * ---------------------------------------------------------------------------------------------- */

/** Default labels for data-cursor="view" / "drag" without an explicit data-cursor-label. */
const LABELS = {
  ar: { view: "عرض", drag: "اسحب" },
  en: { view: "View", drag: "Drag" },
} as const;

type Labels = (typeof LABELS)[keyof typeof LABELS];

type CursorMode = "idle" | "hover" | "label" | "hidden";
type CursorState = {
  mode: CursorMode;
  /** Text of the disc; kept while the disc fades out. */
  label: string;
  /** Hide the custom cursor and give the whole page back its native cursor (overlay above the cursor). */
  native: boolean;
  /** Over a gold surface (a gold button, `data-cursor-tone="ink"`): the ring turns dark to stay legible. */
  ink: boolean;
};

const IDLE: CursorState = { mode: "idle", label: "", native: false, ink: false };

/** The cursor layer's z-index (DESIGN.md scale). Overlays at or above it would cover the cursor. */
const CURSOR_Z = 90;
/** Fields keep the native cursor (text caret, select arrow); iframes receive no pointer events from us. */
const NATIVE_FIELDS = 'input, textarea, select, iframe, [contenteditable]:not([contenteditable="false"])';
const OVERLAYS = '[aria-modal="true"], [data-page-loader]';
/** Gold surfaces where a gold ring would vanish. */
const INK_SURFACES = '.btn-gold, [data-cursor-tone="ink"]';

/** The z-index an overlay is painted at: its own, or that of the nearest positioned ancestor that has one. */
function overlayZ(el: Element): number {
  for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
    const z = Number.parseInt(getComputedStyle(node).zIndex, 10);
    if (Number.isFinite(z)) return z;
  }
  return 0;
}
/** Anything that declares a cursor. The innermost match wins (a button inside a "view" card grows the ring). */
const TARGETS = 'a[href], button, [role="button"], label, summary, [data-cursor], [data-cursor-label]';

function resolveCursor(target: Element | null, labels: Labels): CursorState {
  if (!target) return IDLE;
  if (target.closest('[data-cursor="native"]')) return { ...IDLE, mode: "hidden", native: true };
  const overlay = target.closest(OVERLAYS);
  if (overlay && overlayZ(overlay) >= CURSOR_Z) {
    return { ...IDLE, mode: "hidden", native: true };
  }
  if (target.closest(NATIVE_FIELDS)) return { ...IDLE, mode: "hidden" };

  const el = target.closest(TARGETS);
  if (!el) return IDLE;
  const kind = el.getAttribute("data-cursor");
  // "loupe": the Loupe's lens is the cursor there. "hide": opt out of the custom cursor.
  if (kind === "loupe" || kind === "hide") return { ...IDLE, mode: "hidden" };
  const text = el.getAttribute("data-cursor-label")?.trim();
  if (text) return { ...IDLE, mode: "label", label: text };
  if (kind === "view" || kind === "drag") return { ...IDLE, mode: "label", label: labels[kind] };
  if (el.matches(':disabled, [aria-disabled="true"]')) return IDLE;
  return { ...IDLE, mode: "hover", ink: el.closest(INK_SURFACES) !== null };
}

/** The ring trails the pointer; the dot sits exactly on it. */
const RING_SPRING = { stiffness: 320, damping: 30, mass: 0.55 };
const MODE_SPRING = { type: "spring", stiffness: 380, damping: 28, mass: 0.7 } as const;
const FADE = { duration: 0.28, ease: [0.22, 1, 0.36, 1] } as const;
/** Base ring is 34px; a hover grows it ~1.7×; the label disc is 88px. */
const RING_HOVER = 1.7;
const DISC_FROM = 34 / 88;

/**
 * The jeweler's light: a molten dot exactly on the pointer and a gold hairline ring that trails it on
 * a spring, stretching along its travel with a glint on its leading edge. The ring grows over links
 * and buttons and becomes a plum disc with a label over `data-cursor="view"` / `data-cursor-label="…"`.
 *
 * Opt-outs: `data-cursor="hide"` (no custom cursor, native stays hidden), `data-cursor="native"`
 * (native cursor), `data-cursor="loupe"` (set by Loupe). Fields and iframes always show the native
 * cursor. Renders nothing on touch / coarse pointers and with reduced motion.
 */
export function GoldCursor() {
  const enabled = useFinePointer();
  return enabled ? <CursorLayer /> : null;
}

function CursorLayer() {
  const { locale } = useI18n();
  const pathname = usePathname();

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, RING_SPRING);
  const ringY = useSpring(y, RING_SPRING);

  // Travel of the ring: it stretches along its direction of motion and its glint turns to lead it.
  const vx = useVelocity(ringX);
  const vy = useVelocity(ringY);
  const speed = useTransform(() => Math.hypot(vx.get(), vy.get()));
  const stretch = useTransform(speed, [0, 2600], [1, 1.2], { clamp: true });
  const squash = useTransform(speed, [0, 2600], [1, 0.86], { clamp: true });
  const glint = useTransform(speed, [0, 1400], [0.4, 1], { clamp: true });
  const heading = useMotionValue(0);
  const angle = useSpring(heading, { stiffness: 240, damping: 30 });
  useMotionValueEvent(speed, "change", (v) => {
    if (v < 60) return; // keep the last heading while (nearly) still
    const target = (Math.atan2(vy.get(), vx.get()) * 180) / Math.PI;
    const current = heading.get();
    // Unwrap so the glint takes the short way round instead of spinning through 360°.
    heading.set(current + ((((target - current) % 360) + 540) % 360) - 180);
  });

  const [state, setState] = useState<CursorState>(IDLE);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);

  const labelsRef = useRef<Labels>(LABELS[locale]);
  const refreshRef = useRef<() => void>(() => {});
  useEffect(() => {
    labelsRef.current = LABELS[locale];
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;
    let started = false; // the native cursor stays until the first mouse move
    let shown = false;
    let lastX = -1;
    let lastY = -1;
    let hovered: Element | null = null;
    let scrollTimer = 0;
    const timers = new Set<number>();

    const apply = (target: Element | null) => {
      hovered = target;
      const next = resolveCursor(target, labelsRef.current);
      root.classList.toggle("has-gold-cursor", started && !next.native);
      setState((prev) => {
        const label = next.mode === "label" ? next.label : prev.label;
        const same = prev.mode === next.mode && prev.label === label && prev.native === next.native && prev.ink === next.ink;
        return same ? prev : { ...next, label };
      });
    };
    /** Re-read what is under a still pointer (scroll, route change, DOM swapped by a click). */
    const refresh = () => {
      if (started && lastX >= 0) apply(document.elementFromPoint(lastX, lastY));
    };
    refreshRef.current = refresh;
    const refreshLater = (ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        refresh();
      }, ms);
      timers.add(id);
    };

    const show = (value: boolean) => {
      if (shown === value) return;
      shown = value;
      setVisible(value);
      if (!value) setPressed(false);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return show(false);
      lastX = e.clientX;
      lastY = e.clientY;
      x.set(lastX);
      y.set(lastY);
      if (!shown) {
        // Appear where the pointer is instead of flying in from the last known spot.
        ringX.jump(lastX);
        ringY.jump(lastY);
      }
      if (!started) {
        started = true;
        apply(e.target as Element);
      } else if (hovered && !hovered.isConnected) {
        // The element under the pointer was removed (client navigation, closed dialog…).
        apply(document.elementFromPoint(lastX, lastY));
      }
      show(true);
    };
    const onOver = (e: PointerEvent) => {
      if (started && e.pointerType !== "touch") apply(e.target as Element);
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) show(false); // left the window or went into an iframe
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return show(false);
      setPressed(true);
    };
    const onUp = () => setPressed(false);
    const onClick = () => {
      // A click often swaps what is under the pointer (menu, filter, lightbox): look again.
      requestAnimationFrame(() => requestAnimationFrame(refresh));
      refreshLater(450);
    };
    const onScroll = () => {
      if (!started || scrollTimer) return;
      scrollTimer = window.setTimeout(() => {
        scrollTimer = 0;
        refresh();
      }, 120);
    };
    const onBlur = () => show(false);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") show(false);
    };

    const capture = { capture: true, passive: true } as const;
    document.addEventListener("pointermove", onMove, capture);
    document.addEventListener("pointerover", onOver, capture);
    document.addEventListener("pointerout", onOut, capture);
    document.addEventListener("pointerdown", onDown, capture);
    document.addEventListener("pointerup", onUp, capture);
    document.addEventListener("pointercancel", onUp, capture);
    document.addEventListener("dragend", onUp, capture);
    document.addEventListener("click", onClick, capture);
    window.addEventListener("scroll", onScroll, capture);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("pointermove", onMove, capture);
      document.removeEventListener("pointerover", onOver, capture);
      document.removeEventListener("pointerout", onOut, capture);
      document.removeEventListener("pointerdown", onDown, capture);
      document.removeEventListener("pointerup", onUp, capture);
      document.removeEventListener("pointercancel", onUp, capture);
      document.removeEventListener("dragend", onUp, capture);
      document.removeEventListener("click", onClick, capture);
      window.removeEventListener("scroll", onScroll, capture);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(scrollTimer);
      for (const id of timers) window.clearTimeout(id);
      refreshRef.current = () => {};
      root.classList.remove("has-gold-cursor");
    };
  }, [x, y, ringX, ringY]);

  // Client navigation replaces the page under a still pointer.
  useEffect(() => {
    const frame = requestAnimationFrame(() => refreshRef.current());
    const timer = window.setTimeout(() => refreshRef.current(), 500);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  const { mode } = state;
  const ringOn = visible && (mode === "idle" || mode === "hover");
  const discOn = visible && mode === "label";
  const dotOn = visible && (mode === "idle" || mode === "hover");
  const press = pressed ? 0.84 : 1;

  return (
    <motion.div
      className="gold-cursor"
      aria-hidden="true"
      data-mode={mode}
      data-tone={state.ink ? "ink" : undefined}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={FADE}
    >
      <motion.div className="gold-cursor-follow" style={{ x: ringX, y: ringY }}>
        <motion.div
          className="gold-cursor-ring-box"
          initial={false}
          animate={{
            scale: (mode === "hover" ? RING_HOVER : mode === "label" ? 1 / DISC_FROM : 1) * press,
            opacity: ringOn ? 1 : 0,
          }}
          transition={{ scale: MODE_SPRING, opacity: FADE }}
        >
          <motion.span
            className="gold-cursor-fill"
            initial={false}
            animate={{ opacity: mode === "hover" ? 1 : 0 }}
            transition={FADE}
          />
          <motion.span className="gold-cursor-ring" style={{ rotate: angle, scaleX: stretch, scaleY: squash }}>
            <motion.span className="gold-cursor-glint" style={{ opacity: glint }} />
          </motion.span>
        </motion.div>
        <motion.div
          className="gold-cursor-disc"
          initial={false}
          animate={{ scale: discOn ? (pressed ? 0.9 : 1) : DISC_FROM, opacity: discOn ? 1 : 0 }}
          transition={{ scale: MODE_SPRING, opacity: FADE }}
        >
          <span className="gold-cursor-rhombus" />
          <span className="gold-cursor-label">{state.label}</span>
        </motion.div>
      </motion.div>
      <motion.div className="gold-cursor-follow" style={{ x, y }}>
        <motion.span
          className="gold-cursor-dot"
          initial={false}
          animate={{ scale: pressed ? 0.6 : mode === "hover" ? 0.8 : 1, opacity: dotOn ? 1 : 0 }}
          transition={{ scale: MODE_SPRING, opacity: FADE }}
        />
      </motion.div>
    </motion.div>
  );
}
