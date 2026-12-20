"use client";

import { useLenis } from "lenis/react";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * "Back to top": a real #top link (works without JavaScript), upgraded to a slow glide with Lenis.
 * Afterwards the focus starting point moves to the top of the page, as the native jump would.
 */
export function ChromeBackToTop({ children, className }: { children: ReactNode; className?: string }) {
  const lenis = useLenis();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    lenis.scrollTo(0, {
      duration: Math.min(2.2, 0.9 + window.scrollY / 4000),
      easing: (t) => 1 - Math.pow(1 - t, 4),
      onComplete: () => {
        const body = document.body;
        body.setAttribute("tabindex", "-1");
        body.setAttribute("data-chrome-focus", "");
        body.focus({ preventScroll: true });
        body.removeAttribute("tabindex");
        body.addEventListener("blur", () => body.removeAttribute("data-chrome-focus"), { once: true });
      },
    });
  };

  return (
    <a href="#top" onClick={onClick} className={cn("group", className)}>
      {children}
    </a>
  );
}
