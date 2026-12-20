"use client";

import { animate, cancelFrame, frame, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { cn } from "@/lib/utils";

export type LoupeProps = {
  /** Full-resolution source of the photograph shown inside the lens. */
  src: string;
  children: ReactNode;
  /** Magnification. Default 2.5. */
  zoom?: number;
  /** Lens diameter in px. Default 190. */
  size?: number;
  className?: string;
  disabled?: boolean;
  /** Optional small caption in a corner (e.g. "Hover to magnify"); it fades while the lens is out. */
  hint?: string;
  /** Element to render. Use "span" inside a <button> or other phrasing content. Default "div". */
  as?: "div" | "span";
};

/** Fit of the visible photograph, read from its computed style when the pointer arrives. */
type Fit = { fit: string; posX: [number, number]; posY: [number, number] };

/** object-position token → [fraction of the free space, px offset]. Computed values are % or px. */
function parsePosition(token: string | undefined): [number, number] {
  if (!token) return [0.5, 0];
  if (token.endsWith("%")) return [Number.parseFloat(token) / 100, 0];
  if (token.endsWith("px")) return [0, Number.parseFloat(token)];
  if (token === "left" || token === "top") return [0, 0];
  if (token === "right" || token === "bottom") return [1, 0];
  return [0.5, 0];
}

function readFit(img: HTMLImageElement | null): Fit {
  if (!img) return { fit: "fill", posX: [0.5, 0], posY: [0.5, 0] };
  const style = getComputedStyle(img);
  const [px, py] = style.objectPosition.split(/\s+/);
  return { fit: style.objectFit, posX: parsePosition(px), posY: parsePosition(py) };
}

/** Size of the image as drawn inside a box of w×h, following object-fit. */
function drawnSize(fit: string, w: number, h: number, nw: number, nh: number): [number, number] {
  if (fit === "fill" || !nw || !nh) return [w, h];
  const cover = Math.max(w / nw, h / nh);
  const contain = Math.min(w / nw, h / nh);
  const scale = fit === "cover" ? cover : fit === "contain" ? contain : fit === "scale-down" ? Math.min(1, contain) : 1;
  return [nw * scale, nh * scale];
}

const LENS_IN = { type: "spring", stiffness: 420, damping: 30, mass: 0.6 } as const;
const LENS_OUT = { duration: 0.28, ease: [0.22, 1, 0.36, 1] } as const;

/**
 * A jeweler's loupe over a photograph. Wrap the visible image (usually a next/image with fill and
 * object-cover); under a fine pointer a round lens follows it and shows the same photo magnified,
 * mapped through the image's object-fit / object-position so the lens shows exactly what is under
 * the pointer. The lens is pointer-events: none, so clicks reach the image or link beneath, and it is
 * clipped by the container (place the Loupe inside an ArchFrame and it follows the arch).
 * Keyboard, touch and reduced-motion visitors simply see the photo.
 */
export function Loupe({ src, children, zoom = 2.5, size = 190, className, disabled = false, hint, as: Tag = "div" }: LoupeProps) {
  const fine = useFinePointer();
  const active = fine && !disabled;
  const rootRef = useRef<HTMLElement | null>(null);
  const lensImgRef = useRef<HTMLImageElement>(null);

  const lensX = useMotionValue(0);
  const lensY = useMotionValue(0);
  const imgX = useMotionValue(0);
  const imgY = useMotionValue(0);
  const scale = useMotionValue(0.6);
  const opacity = useMotionValue(0);

  useEffect(() => {
    const root = rootRef.current;
    const lensImg = lensImgRef.current;
    if (!active || !root || !lensImg) return;

    let pointerX = 0;
    let pointerY = 0;
    let inside = false;
    let shown = false;
    let fit: Fit = readFit(null);
    let photo: HTMLImageElement | null = null;
    let fullRequested = false;
    let fullSize: [number, number] | null = null;
    let lastW = 0;
    let lastH = 0;
    let disposed = false;
    // A new src (e.g. a gallery switching photos) must not show the previous photo in the lens.
    lensImg.removeAttribute("src");

    const findPhoto = () => root.querySelector<HTMLImageElement>("img:not([data-loupe-lens])");

    /** Fetch the full-resolution file once, then swap it into the lens. */
    const loadFull = () => {
      if (fullRequested) return;
      fullRequested = true;
      const full = new Image();
      full.decoding = "async";
      full.src = src;
      full
        .decode()
        .then(() => {
          if (disposed) return;
          fullSize = [full.naturalWidth, full.naturalHeight];
          lensImg.src = src;
        })
        .catch(() => {
          /* keep showing the visible image's own file */
        });
    };

    const setShown = (value: boolean) => {
      if (value === shown) return;
      shown = value;
      root.toggleAttribute("data-loupe-active", value);
      if (value) {
        animate(scale, 1, LENS_IN);
        animate(opacity, 1, { duration: 0.22 });
      } else {
        animate(scale, 0.6, LENS_OUT);
        animate(opacity, 0, LENS_OUT);
      }
    };

    // Runs every frame while the pointer is inside: follows the pointer, and also the photo when it
    // moves under a still pointer (smooth scroll, hover zoom, parallax).
    const update = () => {
      if (!inside) return;
      const rootRect = root.getBoundingClientRect();
      if (
        pointerX < rootRect.left ||
        pointerX > rootRect.right ||
        pointerY < rootRect.top ||
        pointerY > rootRect.bottom ||
        !rootRect.width
      ) {
        return setShown(false);
      }
      // Local CSS px (in case an ancestor scales the container).
      const kx = root.offsetWidth ? rootRect.width / root.offsetWidth : 1;
      const ky = root.offsetHeight ? rootRect.height / root.offsetHeight : 1;
      const lx = (pointerX - rootRect.left) / kx;
      const ly = (pointerY - rootRect.top) / ky;

      const box = photo?.isConnected ? photo.getBoundingClientRect() : rootRect;
      const bx = (box.left - rootRect.left) / kx;
      const by = (box.top - rootRect.top) / ky;
      const bw = box.width / kx;
      const bh = box.height / ky;
      const nw = photo?.naturalWidth || fullSize?.[0] || 0;
      const nh = photo?.naturalHeight || fullSize?.[1] || 0;
      const [dw, dh] = drawnSize(fit.fit, bw, bh, nw, nh);
      const ox = bx + (bw - dw) * fit.posX[0] + fit.posX[1];
      const oy = by + (bh - dh) * fit.posY[0] + fit.posY[1];

      // Point under the pointer, in drawn-image px, magnified and centred in the lens.
      const u = lx - ox;
      const v = ly - oy;
      lensX.set(lx - size / 2);
      lensY.set(ly - size / 2);
      imgX.set(size / 2 - u * zoom);
      imgY.set(size / 2 - v * zoom);

      const w = Math.round(dw * zoom);
      const h = Math.round(dh * zoom);
      if (w !== lastW || h !== lastH) {
        lastW = w;
        lastH = h;
        frame.render(() => {
          lensImg.style.width = `${w}px`;
          lensImg.style.height = `${h}px`;
        });
      }
      setShown(true);
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      photo = findPhoto();
      fit = readFit(photo);
      // Start with the file the page already shows (instant), then sharpen with the full-res one.
      if (!lensImg.getAttribute("src")) {
        const visible = photo?.currentSrc || photo?.src;
        lensImg.src = visible || src;
      }
      loadFull();
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!inside) {
        inside = true;
        // Place the lens before it scales in, so it does not slide from the last spot.
        update();
        frame.read(update, true);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!inside) onEnter(e);
    };
    const onLeave = () => {
      inside = false;
      cancelFrame(update);
      setShown(false);
    };

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      disposed = true;
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      cancelFrame(update);
      root.removeAttribute("data-loupe-active");
      scale.jump(0.6);
      opacity.jump(0);
    };
  }, [active, src, zoom, size, lensX, lensY, imgX, imgY, scale, opacity]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        rootRef.current = node;
      }}
      className={cn("loupe", className ?? "relative h-full w-full")}
      data-cursor={active ? "loupe" : undefined}
    >
      {children}
      {active && (
        <motion.span className="loupe-lens" aria-hidden="true" style={{ x: lensX, y: lensY, scale, opacity, width: size, height: size }}>
          <span className="loupe-glass">
            <motion.img ref={lensImgRef} data-loupe-lens="" alt="" draggable={false} decoding="async" style={{ x: imgX, y: imgY }} />
          </span>
        </motion.span>
      )}
      {active && hint && (
        <span className="loupe-hint" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <circle cx="7" cy="7" r="4.6" />
            <path d="m10.4 10.4 3.6 3.6" strokeLinecap="round" />
          </svg>
          {hint}
        </span>
      )}
    </Tag>
  );
}
