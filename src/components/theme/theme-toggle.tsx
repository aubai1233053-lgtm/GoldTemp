"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore, type MouseEvent } from "react";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/utils";

type Theme = "light" | "dark";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

/** The theme lives on <html> (ThemeScript sets it before paint); follow its class list. */
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Set on <html> while the theme change is being revealed (chrome.css scopes its view-transition rules to it). */
const REVEAL_CLASS = "chrome-theme-vt";
const REVEAL_MS = 820;
const REVEAL_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

/**
 * Light / dark switch. Where the View Transitions API exists (and motion is allowed) the new theme
 * pours out from the button in a widening circle of light; elsewhere it switches at once.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  // Unknown on the server; the button stays invisible until the client has read the real theme.
  const theme = useSyncExternalStore<Theme | null>(subscribeTheme, readTheme, () => null);
  const ready = theme !== null;

  function apply(next: Theme) {
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(next);
    try {
      localStorage.setItem("khafaji-theme", next);
    } catch {
      /* ignore */
    }
  }

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof document.startViewTransition !== "function" || root.classList.contains(REVEAL_CLASS)) {
      apply(next);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    // Keyboard activation reports no pointer position: start from the button's centre.
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add(REVEAL_CLASS);
    let transition: ViewTransition;
    try {
      // apply() only touches <html> and storage; the button follows through its class observer.
      transition = document.startViewTransition(() => apply(next));
    } catch {
      root.classList.remove(REVEAL_CLASS);
      apply(next);
      return;
    }
    transition.ready
      .then(() => {
        const keyframes = { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] };
        const timing = { duration: REVEAL_MS, easing: REVEAL_EASE, fill: "both" as const };
        root.animate(keyframes, { ...timing, pseudoElement: "::view-transition-new(root)" });
        // The header is its own snapshot (it stays put during page transitions); it spans the top of
        // the viewport, so the same circle lines up with the page's.
        root.animate(keyframes, { ...timing, pseudoElement: "::view-transition-new(site-header)" });
      })
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove(REVEAL_CLASS));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "light" ? t.nav.themeDark : t.nav.themeLight}
      data-theme={theme ?? undefined}
      className={cn("chrome-theme", !ready && "opacity-0", className)}
    >
      <Sun className="chrome-theme__icon chrome-theme__sun" aria-hidden="true" />
      <Moon className="chrome-theme__icon chrome-theme__moon" aria-hidden="true" />
    </button>
  );
}
