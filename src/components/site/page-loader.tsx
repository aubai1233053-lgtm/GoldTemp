"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

import { LOADER_SEEN_ATTR as SEEN_ATTR, LOADER_SESSION_KEY as SESSION_KEY } from "./page-loader-boot";

/** Shortest time the loader stays up, measured from the start of the page load. */
const MIN_MS = 1400;
/** Longest the loader waits for the page after hydration before opening anyway. */
const MAX_WAIT_MS = 2500;
const EXIT_MS = 620;

/**
 * First-visit session loader: reveals the brand mark, then clips away.
 *
 * It is part of the server-rendered HTML so it covers the page from the very first paint; the page
 * is never visible before it. Returning visitors are marked by PageLoaderBoot and
 * the loader is hidden by CSS before anything is painted.
 */
export function PageLoader() {
  const [phase, setPhase] = useState<"show" | "exit" | "done">("show");

  useEffect(() => {
    const root = document.documentElement;
    // Already seen this session: CSS keeps it hidden, nothing to run.
    if (root.hasAttribute(SEEN_ATTR)) return;

    let cancelled = false;
    let finished = false;
    const timers: number[] = [];

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      setPhase("exit");
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          try {
            sessionStorage.setItem(SESSION_KEY, "1");
          } catch {
            /* private mode — ignore */
          }
          root.setAttribute(SEEN_ATTR, "");
          setPhase("done");
        }, EXIT_MS),
      );
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timers.push(window.setTimeout(finish, 280));
    } else {
      const pageLoaded =
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
      const fontsReady = document.fonts.ready.catch(() => undefined);

      void Promise.all([pageLoaded, fontsReady]).then(() => {
        // performance.now() counts from the start of the navigation, when the loader first painted.
        timers.push(window.setTimeout(finish, Math.max(MIN_MS - performance.now(), 0)));
      });
      timers.push(window.setTimeout(finish, MAX_WAIT_MS));
    }

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      data-page-loader
      className={cn(
        "fixed inset-0 z-[100] flex flex-col items-center justify-center",
        phase === "exit" && "pointer-events-none animate-loader-exit",
      )}
      style={{ backgroundColor: "#170D14" }}
    >
      <div className="flex flex-col items-center gap-8 px-6">
        <div className={cn("size-20 sm:size-24", phase === "show" && "animate-loader-mark")}>
          <BrandMark priority />
        </div>
        <span className="block h-px w-14 overflow-hidden bg-gold/20" aria-hidden="true">
          <span className={cn("block h-full w-full origin-left bg-gold", phase === "show" && "animate-loader-bar")} />
        </span>
      </div>
      <noscript>
        <style>{`[data-page-loader]{display:none!important}`}</style>
      </noscript>
    </div>
  );
}
