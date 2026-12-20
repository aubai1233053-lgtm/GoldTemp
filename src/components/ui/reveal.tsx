"use client";

import { motion, useReducedMotion, type Transition, type Variants } from "motion/react";
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/components/providers";

/** DOM handlers whose names Motion reuses with other signatures (server pages cannot pass handlers anyway). */
type MotionConflicts = "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd";

type RevealProps = Omit<HTMLAttributes<HTMLElement>, MotionConflicts> & {
  children: ReactNode;
  /** Seconds before the entrance starts. */
  delay?: number;
  /** Pixels the content rises from. Default 24. */
  y?: number;
  as?: "div" | "section" | "li" | "article" | "figure";
};

const LUXE = [0.22, 1, 0.36, 1] as const;
const POUR = [0.65, 0, 0.35, 1] as const;

/** Triggers as soon as the element is a little way into the viewport, whatever its height; once. */
const VIEWPORT = { once: true, amount: "some", margin: "0px 0px -8% 0px" } as const;

/** Reduced motion: no travel, at most a short fade. */
const QUICK: Transition = { duration: 0.2, ease: "linear" };

/** Drops the CSS failsafe hook once hydrated (see motion-type.css); no re-render needed. */
function useReleaseFailsafe<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.removeAttribute("data-reveal-pending");
  }, []);
  return ref;
}

/**
 * Fades and rises into place the first time it is scrolled into view. A client component that takes
 * only serialisable props, so server pages use it as a plain wrapper (id, aria-*, className …).
 */
export function Reveal({ children, delay = 0, y = 24, as = "div", ...rest }: RevealProps) {
  const reduce = useReducedMotion();
  const ref = useReleaseFailsafe<HTMLElement>();
  // One tag at a time; the union of motion components is too wide for TypeScript to spread props onto.
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag
      {...rest}
      ref={ref as React.Ref<HTMLDivElement>}
      data-reveal=""
      data-reveal-kind="rise"
      data-reveal-pending=""
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={reduce ? QUICK : { duration: 0.9, delay, ease: LUXE }}
    >
      {children}
    </Tag>
  );
}

/**
 * Unveils its child with a clip-path sweep (from the bottom edge, or from the reading start edge)
 * while the content settles from a slight zoom. The clip is removed when done, so nothing inside
 * stays clipped. Reduced motion: shown at once.
 */
export function ImageReveal({
  children,
  className,
  delay = 0,
  from = "bottom",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Edge the unveil starts from. "start" mirrors in Arabic. Default "bottom". */
  from?: "bottom" | "start";
}) {
  const reduce = useReducedMotion();
  const { dir } = useI18n();
  const ref = useReleaseFailsafe<HTMLDivElement>();
  const innerRef = useReleaseFailsafe<HTMLDivElement>();
  const hidden =
    from === "start" ? (dir === "rtl" ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)") : "inset(100% 0% 0% 0%)";

  const frame: Variants = {
    hidden: { clipPath: hidden },
    shown: {
      clipPath: "inset(0% 0% 0% 0%)",
      transitionEnd: { clipPath: "none" },
      transition: reduce ? { duration: 0 } : { duration: 1.3, delay, ease: POUR },
    },
  };
  const content: Variants = {
    hidden: { scale: 1.12 },
    shown: { scale: 1, transition: reduce ? { duration: 0 } : { duration: 1.8, delay, ease: LUXE } },
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      data-reveal=""
      data-reveal-kind="unveil"
      data-reveal-pending=""
      initial="hidden"
      whileInView="shown"
      viewport={VIEWPORT}
      variants={frame}
    >
      <motion.div ref={innerRef} data-reveal="" data-reveal-kind="unveil-inner" data-reveal-pending="" variants={content}>
        {children}
      </motion.div>
    </motion.div>
  );
}
