"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const SESSION_KEY = "khafaji-loader-seen";

/**
 * First-visit session loader: reveals the brand mark, then clips away.
 */
export function PageLoader() {
  const [phase, setPhase] = useState<"boot" | "show" | "exit" | "done">("boot");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        setPhase("done");
        return;
      }
    } catch {
      /* private mode — still show once */
    }

    setPhase("show");
    const started = performance.now();
    const minMs = 1400;
    const maxMs = 2200;
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      setPhase("exit");
      window.setTimeout(() => {
        if (cancelled) return;
        try {
          sessionStorage.setItem(SESSION_KEY, "1");
        } catch {
          /* ignore */
        }
        setPhase("done");
      }, 620);
    };

    const waitReady = async () => {
      try {
        await document.fonts.ready;
      } catch {
        /* ignore */
      }
      const elapsed = performance.now() - started;
      const wait = Math.max(minMs - elapsed, 0);
      window.setTimeout(finish, Math.min(wait, maxMs - elapsed));
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      window.setTimeout(finish, 280);
    } else {
      void waitReady();
      window.setTimeout(finish, maxMs);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  if (phase === "boot" || phase === "done") return null;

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
