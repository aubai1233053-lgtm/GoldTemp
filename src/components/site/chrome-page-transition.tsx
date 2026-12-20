"use client";

import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

/**
 * The route transition's boundary (styles: chrome.css, "Page transitions"). In the browser it is
 * keyed by the path, so every change of page plays it — between sections, and also inside one (the
 * catalog → a collection, one piece → another), where the template itself would stay mounted.
 * Query-string changes (the catalog's filters) keep the same page and do not.
 *
 * The path is only read in the browser: on the server usePathname() is URL data, which would turn
 * every page under a catch-all or not-yet-generated param into a blocking dynamic hole (Next's
 * prerender error "encountered URL data outside <Suspense>"). Keys never reach the DOM, so the server
 * markup (unkeyed) and the hydrated tree (keyed) are identical.
 */
export function ChromePageTransition({ children }: { children: ReactNode }) {
  return typeof window === "undefined" ? <Boundary>{children}</Boundary> : <KeyedByPath>{children}</KeyedByPath>;
}

function KeyedByPath({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <Boundary key={pathname}>{children}</Boundary>;
}

function Boundary({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="chrome-enter" exit="chrome-exit" default="none">
      <div className="chrome-page">{children}</div>
    </ViewTransition>
  );
}
