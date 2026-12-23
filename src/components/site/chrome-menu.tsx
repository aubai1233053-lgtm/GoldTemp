"use client";

import Image from "next/image";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useLenis } from "lenis/react";
import { Phone, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { ARCH_RISE, archPath } from "@/components/motion/arch";
import { MoltenGold } from "@/components/motion/molten-gold";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/utils";

export type ChromeMenuProps = {
  open: boolean;
  onClose: () => void;
  links: { href: string; label: string }[];
  isActive: (href: string) => boolean;
  whatsappHref: string;
  phone: string;
  phoneHref: string;
  /** The site header: it stays above the open menu, so its controls (the X among them) join the focus loop. */
  headerRef?: RefObject<HTMLElement | null>;
};

const EASE_POUR = [0.65, 0, 0.35, 1] as const;
/** Opens a touch quicker than it settles: the doorway answers the tap at once. */
const EASE_OPEN = [0.5, 0, 0.18, 1] as const;
const EASE_LUXE = [0.22, 1, 0.36, 1] as const;
const OPEN_S = 0.95;
const CLOSE_S = 0.62;

/** The site's pointed arch on a unit box (width 1, apex at y 0, springing at 0.56, base at y 1). */
const UNIT_ARCH = archPath(0, ARCH_RISE.pointed);
const NUMBER_PAIR = /(-?\d*\.?\d+(?:e-?\d+)?),(-?\d*\.?\d+(?:e-?\d+)?)/g;
/** Apex height above the bottom edge, in arch widths: the arch shows a little of its straight sides. */
export const LIFT = 0.78;

/** Top edge of the unit arch: y for x in 0–1, sampled from its four Bézier curves. */
const archTop: (x: number) => number = (() => {
  const nums = (UNIT_ARCH.match(NUMBER_PAIR) ?? []).map((pair) => pair.split(",").map(Number) as [number, number]);
  // M p0, L p1, then four cubics of three points each.
  const pts: [number, number][] = [];
  let from = nums[1];
  for (let c = 0; c < 4; c++) {
    const [c1, c2, to] = nums.slice(2 + c * 3, 5 + c * 3);
    if (!from || !c1 || !c2 || !to) break;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const m = 1 - t;
      const k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      pts.push([k[0] * from[0] + k[1] * c1[0] + k[2] * c2[0] + k[3] * to[0], k[0] * from[1] + k[1] * c1[1] + k[2] * c2[1] + k[3] * to[1]]);
    }
    from = to;
  }
  pts.sort((a, b) => a[0] - b[0]);
  return (x: number) => {
    if (pts.length === 0) return ARCH_RISE.pointed;
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      if (x <= x1) {
        const [x0, y0] = pts[i - 1];
        return y0 + ((y1 - y0) * (x - x0)) / Math.max(x1 - x0, 1e-6);
      }
    }
    return pts[pts.length - 1][1];
  };
})();

/** Smallest arch width (px) that, standing on the bottom edge, covers a w × h screen's top corners. */
export function coverWidth(w: number, h: number): number {
  const covers = (s: number) => h - LIFT * s + archTop(0.5 - w / (2 * s)) * s <= 0;
  let lo = Math.max(w, 1);
  let hi = 5 * Math.max(w, h);
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (covers(mid)) hi = mid;
    else lo = mid;
  }
  return hi * 1.02;
}

/**
 * Full-screen arch path in px: an arch standing on the bottom edge of a w × h screen, centred,
 * `progress` × the width that just covers the screen (0: nothing shows, 1: every corner covered).
 */
function archOnScreen(progress: number, w: number, h: number, cover: number, closed: boolean): string {
  const s = Math.max(0, progress) * cover;
  const x0 = w / 2 - s / 2;
  const y0 = h - s * LIFT;
  const d = UNIT_ARCH.replace(NUMBER_PAIR, (_, x: string, y: string) => {
    const px = x0 + Number(x) * s;
    const py = y0 + Number(y) * s;
    return `${Math.round(px * 10) / 10},${Math.round(py * 10) / 10}`;
  });
  return closed ? d : d.replace(/\s*Z\s*$/, "");
}

/** Mobile navigation: a plum room behind an arch that rises from the foot of the screen. */
export function ChromeMenu(props: ChromeMenuProps) {
  return <AnimatePresence>{props.open && <MenuRoom key="menu" {...props} />}</AnimatePresence>;
}

const FOCUSABLE = "a[href], button:not([disabled])";

/** Focusable elements that are actually rendered (the header's desktop links are display:none here). */
function focusables(root: HTMLElement | null | undefined): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

function MenuRoom({ onClose, links, isActive, whatsappHref, phone, phoneHref, headerRef }: ChromeMenuProps) {
  const { t, dir } = useI18n();
  const reduce = useReducedMotion() ?? false;
  const lenis = useLenis();
  const [isPresent, safeToRemove] = usePresence();
  const roomRef = useRef<HTMLDivElement>(null);
  /** The molten field mounts once the arch has opened, so compiling its shader never stalls the opening. */
  const [metal, setMetal] = useState(false);

  const grow = useMotionValue(reduce ? 1 : 0);
  const fade = useMotionValue(reduce ? 0 : 1);
  const vw = useMotionValue(0);
  const vh = useMotionValue(0);
  const cover = useMotionValue(0);
  const clipPath = useTransform<number, string>([grow, vw, vh, cover], ([g, w, h, c]) =>
    reduce || g >= 1 || w === 0 ? "none" : `path("${archOnScreen(g, w, h, c, true)}")`,
  );
  const rim = useTransform<number, string>([grow, vw, vh, cover], ([g, w, h, c]) =>
    w === 0 ? "" : archOnScreen(g, w, h, c, false),
  );
  const rimOpacity = useTransform(grow, [0, 0.05, 0.86, 1], [0, 1, 0.9, 0]);

  // Viewport size for the arch (the room is full-screen and fixed).
  useEffect(() => {
    const measure = () => {
      vw.set(window.innerWidth);
      vh.set(window.innerHeight);
      cover.set(coverWidth(window.innerWidth, window.innerHeight));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [vw, vh, cover]);

  // Open: the arch rises. Close: it sinks back to the foot of the screen, then the room unmounts.
  useEffect(() => {
    if (reduce) {
      if (isPresent) {
        fade.set(0);
        const c = animate(fade, 1, { duration: 0.2, onComplete: () => setMetal(true) });
        return () => c.stop();
      }
      const c = animate(fade, 0, { duration: 0.18, onComplete: () => safeToRemove?.() });
      return () => c.stop();
    }
    if (isPresent) {
      const c = animate(grow, 1, { duration: OPEN_S, ease: EASE_OPEN, onComplete: () => setMetal(true) });
      return () => c.stop();
    }
    const c = animate(grow, 0, { duration: CLOSE_S, ease: EASE_POUR, delay: 0.14, onComplete: () => safeToRemove?.() });
    return () => c.stop();
  }, [isPresent, reduce, grow, fade, safeToRemove]);

  // Dialog behaviour: scroll lock (Lenis and native), the page behind made inert, initial focus,
  // Escape, and a focus loop over the header (logo, theme, language, the X) and the menu.
  useEffect(() => {
    if (!isPresent) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lenis?.stop();
    // This site's own page and footer (Next may keep the other language's, hidden, in the document).
    const site = headerRef?.current?.closest("[data-site]") ?? document;
    const behind = [site.querySelector<HTMLElement>("main"), site.querySelector<HTMLElement>("footer.chrome-footer")].filter(
      (el): el is HTMLElement => !!el && !el.inert,
    );
    behind.forEach((el) => (el.inert = true));
    roomRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const loop = [...focusables(headerRef?.current), ...focusables(roomRef.current)];
      const first = loop[0];
      const last = loop[loop.length - 1];
      if (!first || !last) return;
      const active = document.activeElement as HTMLElement | null;
      if (!active || !loop.includes(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      lenis?.start();
      behind.forEach((el) => (el.inert = false));
      window.removeEventListener("keydown", onKey);
    };
  }, [isPresent, onClose, lenis, headerRef]);

  const state = isPresent ? "in" : "out";

  return (
    <div className="chrome-menu fixed inset-0 z-40 lg:hidden" style={{ viewTransitionName: "chrome-menu" }}>
      <motion.div
        id="mobile-menu"
        ref={roomRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.menu}
        data-lenis-prevent=""
        className="chrome-menu__room absolute inset-0 flex flex-col overflow-y-auto overscroll-contain bg-plum text-pearl"
        style={{ clipPath, opacity: fade }}
      >
        {metal ? (
          <MoltenGold tone="dark" intensity={0.32} speed={0.8} scale={0.85} paused={!isPresent} className="chrome-menu__metal" />
        ) : (
          <div aria-hidden="true" className="chrome-menu__metal-still pointer-events-none absolute inset-0" />
        )}
        <div aria-hidden="true" className="chrome-menu__veil pointer-events-none absolute inset-0" />
        {/* Shade under the header, so links scrolled up (short landscape screens) pass beneath it cleanly. */}
        <div aria-hidden="true" className="chrome-menu__scrim" />

        <nav aria-label={t.nav.primary} className="shell relative flex flex-1 flex-col justify-center pt-24 pb-8">
          <ul className="flex flex-col gap-1 xs:gap-2">
            {links.map((link, i) => {
              const active = isActive(link.href);
              return (
                <li key={link.href} className="chrome-menu__item">
                  <Link
                    href={link.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn("chrome-menu__link group", active && "is-active")}
                  >
                    <MenuWord index={i} count={links.length} state={state} reduce={reduce} turn={dir === "rtl" ? -4 : 4}>
                      <span aria-hidden="true" className="chrome-menu__drop" />
                      {link.href.endsWith("/collections") && <Image className="menu-jewel" src="/samples/covers/rings.webp" alt="" width={48} height={48} />}
                      <span className={cn("chrome-menu__label", active && "text-molten")}>{link.label}</span>
                    </MenuWord>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <motion.div
          className="shell relative pb-[max(env(safe-area-inset-bottom),1.5rem)]"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={state === "in" ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : 10 }}
          transition={
            state === "in"
              ? { delay: reduce ? 0 : 0.55, duration: reduce ? 0.2 : 0.8, ease: EASE_LUXE }
              : { duration: 0.2, ease: EASE_LUXE }
          }
        >
          <div className="chrome-menu__rule" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-5">
            <a href={phoneHref} className="chrome-menu__contact">
              <Phone className="size-4 shrink-0 text-gold" aria-hidden="true" />
              <span dir="ltr">{phone}</span>
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="chrome-menu__contact">
              <WhatsAppIcon size={16} className="shrink-0 text-gold" />
              {t.contact.whatsapp}
            </a>
          </div>
          <p className="mt-3 flex items-center gap-2.5 text-sm text-pearl/60">
            <span aria-hidden="true" className="inline-block size-[0.36rem] shrink-0 rotate-45 bg-gold/80" />
            {t.brand.location}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="sr-only focus-visible:not-sr-only focus-visible:mt-3 focus-visible:inline-flex focus-visible:h-11 focus-visible:items-center focus-visible:gap-2 focus-visible:text-sm"
          >
            <X className="size-4" aria-hidden="true" /> {t.nav.closeMenu}
          </button>
        </motion.div>
      </motion.div>

      {/* Molten hairline riding the edge of the arch while it rises or sinks. */}
      {!reduce && (
        <svg aria-hidden="true" className="chrome-menu__rim pointer-events-none absolute inset-0 h-full w-full" focusable="false">
          <RimPath d={rim} opacity={rimOpacity} />
        </svg>
      )}
    </div>
  );
}

function RimPath({ d, opacity }: { d: MotionValue<string>; opacity: MotionValue<number> }) {
  return <motion.path d={d} style={{ opacity }} />;
}

/** One link label rising from behind its own mask, one after another; reversed when the room closes. */
function MenuWord({
  children,
  index,
  count,
  state,
  reduce,
  turn,
}: {
  children: ReactNode;
  index: number;
  count: number;
  state: "in" | "out";
  reduce: boolean;
  /** Degrees the word leans while hidden; mirrored for right-to-left. */
  turn: number;
}) {
  return (
    <span className="chrome-menu__mask">
      <motion.span
        className="chrome-menu__word"
        initial={reduce ? false : { y: "115%", rotate: turn }}
        animate={state === "in" ? { y: "0%", rotate: 0 } : { y: reduce ? "0%" : "115%", rotate: reduce ? 0 : turn * 0.75 }}
        transition={
          state === "in"
            ? { delay: 0.3 + index * 0.07, duration: 1, ease: EASE_LUXE }
            : { delay: (count - 1 - index) * 0.025, duration: 0.32, ease: [0.55, 0, 0.75, 0.2] }
        }
      >
        {children}
      </motion.span>
    </span>
  );
}
